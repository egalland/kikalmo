export const MODERATION_LABELS={warning:'Avertissement',mute:'Chat coupé',suspend:'Suspension des salons'} as const;
export const MODERATION_DURATIONS=[{minutes:15,label:'15 minutes'},{minutes:60,label:'1 heure'},{minutes:1440,label:'24 heures'},{minutes:10080,label:'7 jours'}];
export type ModerationKind=keyof typeof MODERATION_LABELS;
export type ModerationAction={id:string;kind:ModerationKind;reason:string;createdAt:number;expiresAt:number|null;revokedAt:number|null;acknowledgedAt:number|null;revokeReason:string};
export type ModerationState={actions:ModerationAction[];mutedUntil:number|null;suspendedUntil:number|null};
export const EMPTY_MODERATION:ModerationState={actions:[],mutedUntil:null,suspendedUntil:null};
