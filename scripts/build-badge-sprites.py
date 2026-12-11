"""Bake registered material effects for Kikalmo's badge costumes.

Run with Python, Pillow and NumPy. For unreleased costumes, supply their
manifests with --assets. Paths use thousandths of the final art's width and
height. Local sprite patches leave the player's face and body independent.
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
FRAME_COUNT, COLUMNS = 40, 8
CELL_W, CELL_H = 192, 160
PALETTES = {
    'copper': ((213, 106, 52), (255, 222, 154)),
    'steel': ((98, 167, 193), (222, 246, 255)),
    'gold': ((255, 158, 36), (255, 242, 165)),
    'platinum': ((169, 167, 218), (251, 250, 255)),
    'prism': ((83, 219, 255), (252, 248, 255)),
    'brass': ((220, 141, 54), (255, 237, 167)),
}

# Each trace is (start fraction, end fraction, polyline in art coordinates).
# Independent light sequences follow individual seams or engraved details.
DESIGNS = {
    240: [
        ('cercle-de-bronze','copper',16,[(0,1,[(266,270),(315,213),(419,176),(501,162),(604,174),(690,210)])]),
        ('boucle-de-ceinture','brass',13,[(0,.67,[(454,853),(458,816),(521,808),(537,826)]),
                                          (.40,1,[(537,826),(533,865),(475,870)])]),
    ],
    241: [
        ('acier-du-heaume','steel',26,[(0,.66,[(499,27),(505,92),(504,181)]),
                                      (.24,1,[(322,225),(402,192),(498,185),(604,210),(672,248)])]),
        ('epaulieres','steel',23,[(0,.70,[(205,583),(272,588),(334,576),(363,545)]),
                                 (.30,1,[(637,546),(660,575),(722,590),(778,583)])]),
    ],
    242: [
        ('filigrane-du-plastron','gold',24,[(0,.67,[(343,675),(365,739),(409,780),(496,817)]),
                                           (.22,1,[(658,675),(631,738),(589,781),(498,817)])]),
        ('attaches-et-spallieres','gold',25,[(0,.58,[(185,605),(243,603),(329,568),(385,540)]),
                                            (.30,1,[(608,540),(663,581),(727,596),(789,603)])]),
    ],
    243: [
        ('ailettes-de-platine','platinum',23,[(0,.67,[(229,114),(220,171),(246,247),(278,285)]),
                                              (.35,1,[(774,113),(778,181),(757,242),(722,286)])]),
        ('chaine-du-manteau','platinum',28,[(0,.80,[(219,515),(278,559),(372,551),(434,588),(501,618)]),
                                           (.20,1,[(501,618),(563,587),(625,551),(724,561),(778,515)])]),
    ],
    244: [
        ('couronne-prismatique','prism',29,[(0,.6,[(291,154),(345,190),(345,74),(423,144),(499,23)]),
                                           (.26,1,[(499,23),(574,144),(650,75),(650,190),(708,158)]),
                                           (.31,.88,[(431,193),(502,149),(564,189)])]),
        ('refraction-des-plaques','prism',37,[(0,.59,[(229,568),(304,519),(385,582),(497,617)]),
                                            (.14,.73,[(497,617),(608,582),(701,521),(769,566)]),
                                            (.33,.90,[(337,769),(401,819),(504,847),(606,816),(658,771)]),
                                            (.53,1,[(321,857),(398,897),(503,931),(603,898),(672,854)])]),
    ],
    246: [('voyelles-retrouvees','vowels',0,[])],
}

# Light catches on a few stationary, raised details as the material
# reflection travels past them. Positions are measured on the artwork.
# Each group lists (x, y, time of peak, strength). A catch lasts a little
# over half a second, giving the bright point and its rays time to resolve.
CATCHES = {
    'cercle-de-bronze': [(501,163,.55,.88)],
    'boucle-de-ceinture': [(504,823,.42,.90)],
    'acier-du-heaume': [(502,174,.48,1)],
    'epaulieres': [(356,552,.40,1),(650,563,.76,.72)],
    'filigrane-du-plastron': [(418,787,.38,.84),(501,819,.64,1)],
    'attaches-et-spallieres': [(388,544,.37,1),(611,540,.69,.83)],
    'ailettes-de-platine': [(278,285,.43,1),(723,285,.71,.83)],
    'chaine-du-manteau': [(378,554,.39,1),(622,553,.68,.84)],
    'couronne-prismatique': [(345,76,.32,.80),(500,148,.54,1),(649,78,.75,.80)],
    'refraction-des-plaques': [(384,586,.32,.8),(614,585,.49,.79),(501,845,.67,1)],
}
# Ray length and white core radius, in a 1024px costume. Copper has short,
# warm rays. Platinum and diamond produce longer and cooler diffraction.
OPTICS = {
    'copper': (64,10), 'brass': (55,9), 'steel': (96,12),
    'gold': (111,13), 'platinum': (127,14), 'prism': (151,16),
}


def specular_catch(x, y, cx, cy, time, peak, spec, strength, material, rim):
    """Local optical response of an illuminated stitch, rivet or facet."""
    dt = (time-peak)/.23
    phase = (1+math.cos(math.pi*dt))*.5
    # The point appears first. The fine rays follow and fade smoothly.
    wings = (.5+.5*math.cos(math.pi*(dt-.10)/.9)) if abs(dt-.10)<.9 else 0
    length, core_radius = spec
    length *= (.38+.62*wings)*(.76+.24*strength)
    angle = math.radians(-18+5*(time-peak)+7*(cx%3)/3)
    dx,dy = x-cx,y-cy
    u = dx*math.cos(angle)+dy*math.sin(angle)
    v = dy*math.cos(angle)-dx*math.sin(angle)
    dist = np.hypot(u,v)
    point = np.exp(-.86*(dist/(core_radius*(.67+.33*phase)))**2)
    bloom = np.exp(-1.5*(dist/(core_radius*2.9))**2)

    def spike(along, across, extent):
        taper = np.maximum(0, 1-np.abs(along)/extent)
        thickness = core_radius*(.17+.38*taper)
        return taper**.92*np.exp(-(across/thickness)**2)

    rays = spike(u,v,length)+.85*spike(v,u,length*.77)
    if material in ('prism','platinum','gold'):
        diagonal = (u+v)/math.sqrt(2)
        perpendicular = (u-v)/math.sqrt(2)
        rays += (.43 if material=='prism' else .23)*spike(diagonal,perpendicular,length*.48)
    light = np.clip(strength*(phase*(1.45*point+.50*bloom)+1.52*wings*rays),0,1)
    warmth = np.clip(.32+rays*.30+point*.72,0,1)[...,None]
    hue = rim
    if material=='prism':
        band = (.5+.5*np.sin(u/(core_radius*.83)+time*5))[...,None]
        hue = np.array([.34,.88,1.])*(1-band)+np.array([.86,.52,1.])*band
    color = np.minimum(1,hue*(1-warmth)+warmth)
    return light,color


def vowel_frames(name):
    # The base tablet spells T_MPL_. Embroider the two missing E's using
    # the letter designer's line widths and colours, in their actual slots.
    left, top, w, h = 427, 894, 199, 48
    factor = 4
    full_size = (w*factor,h*factor)
    result = []
    for i in range(FRAME_COUNT):
        p = i/(FRAME_COUNT-1)
        fabric = Image.new('RGBA',full_size)
        draw = ImageDraw.Draw(fabric)
        for cx, delay in [(448,0),(604,.17)]:
            traced = np.clip((p-delay)/.30,0,1)
            opacity = min(1,max(0,(1-p)/.17))
            if traced<=0 or opacity<=0:
                continue
            arms = [((cx-10,902),(cx-10,929)),((cx-10,903),(cx+10,903)),
                    ((cx-10,916),(cx+7,916)),((cx-10,929),(cx+10,929))]
            for n,(a,b) in enumerate(arms):
                length = np.clip(traced*len(arms)-n, 0,1)
                if length<=0:
                    continue
                a = np.array([(a[0]-left)*factor,(a[1]-top)*factor])
                b = np.array([(b[0]-left)*factor,(b[1]-top)*factor])
                end = a+length*(b-a)
                coords = [tuple(a),tuple(end)]
                draw.line(coords, fill=(96,57,32,round(252*opacity)),width=5*factor)
                for pos in (a,end):
                    draw.ellipse((pos[0]-2.5*factor,pos[1]-2.5*factor,pos[0]+2.5*factor,pos[1]+2.5*factor),
                                 fill=(96,57,32,round(252*opacity)))
        result.append(fabric.resize((CELL_W,CELL_H),Image.Resampling.LANCZOS))
    return {'name':name,'box':[left,top,w,h]}, result


def build_track(art, track):
    name, material, width, routes = track
    if material == 'vowels':
        return vowel_frames(name)
    aw, ah = art.size
    scale = np.array([aw, ah]) / 1000
    radius = width * aw / 1000
    catches = [(cx*scale[0],cy*scale[1],peak,strength) for cx,cy,peak,strength in CATCHES[name]]
    optics = np.array(OPTICS[material])*aw/1024
    paths = [(start, stop, np.array(points) * scale) for start, stop, points in routes]
    points = np.concatenate([path for _, _, path in paths])
    centers = np.array([[cx,cy] for cx,cy,_,_ in catches])
    lo = np.minimum(points.min(axis=0)-3.8*radius, centers.min(axis=0)-optics[0]-3)
    hi = np.maximum(points.max(axis=0)+3.8*radius, centers.max(axis=0)+optics[0]+3)
    lo = np.maximum(0,np.floor(lo)).astype(int)
    hi = np.minimum([aw,ah],np.ceil(hi)).astype(int)
    w, h = hi - lo
    crop = art.crop((*lo, *hi)).resize((CELL_W, CELL_H), Image.Resampling.LANCZOS)
    rgba = np.asarray(crop).astype(np.float32)/255
    relief = np.asarray(crop.convert('L')).astype(np.float32)/255
    blur = np.asarray(crop.convert('L').filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255
    # Wool stitches retain their individual relief under the moving light.
    texture = np.clip(.52 + .42*relief + 2.4*(relief-blur), .23, 1)
    y,x = np.mgrid[:CELL_H, :CELL_W]
    x = lo[0] + (x+.5) * w/CELL_W
    y = lo[1] + (y+.5) * h/CELL_H
    halo, rim = (np.array(rgb, dtype=np.float32)/255 for rgb in PALETTES[material])
    prepared = []
    for start, stop, path in paths:
        segments = np.diff(path, axis=0)
        lengths = np.linalg.norm(segments,axis=1)
        if np.any(lengths == 0):
            raise ValueError(f'Coincident controls on {name}')
        cumulative = np.r_[0, np.cumsum(lengths)]
        nearest = np.full(x.shape, np.inf)
        phase = np.zeros(x.shape)
        for i, ((ax,ay), (dx,dy), length) in enumerate(zip(path, segments, lengths)):
            projection = np.clip(((x-ax)*dx+(y-ay)*dy) / length**2, 0, 1)
            distance = np.hypot(x-ax-projection*dx,y-ay-projection*dy)
            closer = distance < nearest
            phase[closer] = (cumulative[i]+projection[closer]*length)/cumulative[-1]
            nearest = np.minimum(nearest, distance)
        prepared.append((start, stop, path, cumulative, nearest/radius, phase))

    frames = []
    for i in range(FRAME_COUNT):
        time = i/(FRAME_COUNT-1)
        light = np.zeros((CELL_H,CELL_W),dtype=np.float32)
        colors = np.zeros((*light.shape,3),dtype=np.float32)
        for start, stop, path, cumulative, distance, phase in prepared:
            p = (time-start)/(stop-start)
            if not 0 < p < 1:
                continue
            fade = min(1,p/.12,(1-p)/.17)
            eased = p*p*(3-2*p)
            # The broad warm reflection has a narrow travelling highlight
            # and a softer trail which clings to the texture of the metal.
            lag = phase-eased
            broad = np.exp(-1.3*distance**2 - (lag/.23)**2)
            seam = np.exp(-5.4*distance**2 - (lag/.14)**2)
            ribbon = (.96*broad*texture + .62*seam)*fade
            px = np.interp(eased*cumulative[-1], cumulative, path[:,0])
            py = np.interp(eased*cumulative[-1], cumulative, path[:,1])
            dx, dy = (x-px)/radius, (y-py)/radius
            axis = dx + .27*dy
            across = dy - .27*dx
            # A small travelling highlight rides the broad band of metal.
            sparkle = np.exp(-axis**2/3.8 - across**2/.085)
            if material in ('prism','platinum','steel','brass'):
                sparkle += .75*np.exp(-axis**2/.054 - across**2/1.65)
            shine = np.clip((.30+.7*math.sin(math.pi*p)**2)*sparkle*fade,0,1)
            power = np.clip(ribbon + shine,0,1)
            hot = np.clip(.79*seam + .88*shine,.08,1)[...,None]
            color = halo*(1-hot) + rim*hot
            if material == 'prism':
                # Cold diffraction fringe: cyan and amethyst split as the
                # optical front passes under the filigree; its core is white.
                split = (np.sin(2.4*axis+1.6*across+5*p)*.5+.5)[...,None]
                spectral = np.array([.30,.95,1.])*(1-split) + np.array([.92,.52,1.])*split
                color = spectral*(1-hot)+rim*hot
            white = np.clip(shine**2*.78,0,1)[...,None]
            color = color*(1-white)+white
            take = power > light
            colors[take] = color[take]
            light = np.maximum(light, power)
        light *= rgba[:,:,3]
        for cx,cy,peak,strength in catches:
            if abs(time-peak)>=.23:
                continue
            emission,color = specular_catch(x,y,cx,cy,time,peak,optics,strength,material,rim)
            # A tiny amount of diffraction can extend beyond the tips of the
            # diamond crown. Keep all other light on the armour and out of
            # the open face window.
            spill = .60 if material=='prism' and cy<ah*.17 else 0
            emission *= spill+(1-spill)*rgba[:,:,3]
            combined = emission+light*(1-emission)
            colors = (color*emission[...,None] + colors*(light*(1-emission))[...,None]) / np.maximum(combined[...,None],1e-8)
            light = combined
        alpha = (np.clip(light,0,1)*255).round().astype(np.uint8)
        rgb = (np.clip(colors,0,1)*255).round().astype(np.uint8)
        frames.append(Image.fromarray(np.dstack((rgb,alpha))))
    return {'name': name, 'box': [int(lo[0]), int(lo[1]), int(w), int(h)]}, frames


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--assets', nargs='+', type=Path, default=[ROOT/'lib/costume-assets.json'])
    args = parser.parse_args()
    assets = [item for path in args.assets for item in json.loads(path.read_text(encoding='utf-8-sig'))]
    by_id = {item['id']:item for item in assets}
    folder = ROOT/'public/puppets/badge-sprites'
    folder.mkdir(exist_ok=True)
    metadata = {}
    for costume_id, tracks in DESIGNS.items():
        name = Path(by_id[costume_id]['url']).stem
        art = Image.open(ROOT/'public'/by_id[costume_id]['url'].lstrip('/')).convert('RGBA')
        atlas = Image.new('RGBA',(COLUMNS*CELL_W,len(tracks)*FRAME_COUNT//COLUMNS*CELL_H))
        meta = {'url':f'/puppets/badge-sprites/{name}.webp','tracks':[]}
        for lane, track in enumerate(tracks):
            geometry, cells = build_track(art,track)
            meta['tracks'].append(geometry)
            for index, cell in enumerate(cells, start=lane*FRAME_COUNT):
                atlas.paste(cell,((index%COLUMNS)*CELL_W,(index//COLUMNS)*CELL_H))
        atlas.save(folder/f'{name}.webp', lossless=True, method=5)
        metadata[str(costume_id)] = meta
    (ROOT/'lib/badge-costume-sprites.json').write_text(
        json.dumps(metadata,indent=2,ensure_ascii=False)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
