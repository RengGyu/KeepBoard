import type {GeometryPoint} from './photoGeometry';

export interface RegistrationTemplate {
 id: string;
 label: string;
 reference: string;
 rows: number;
 columns: number;
}

export interface RegistrationObject {
 ref: string;
 pieceId: string;
 label: string;
 componentId: string;
 quantity: number | null;
 center: GeometryPoint | null;
 // A manual location, an existing address or a grouped observation takes precedence.
 eligible: boolean;
 occupiedAddresses?: string[];
 modelAddress?: string;
}

export interface BoardQuestion {
 key: string;
 reason: 'missing-direction' | 'missing-board';
 evidenceId: string;
 photoSHA: string;
 taskId: string;
 frameSHA: string;
 template: RegistrationTemplate;
 objects: RegistrationObject[];
 cells: {row:number; column:number; address:string; slotId:string|null; capacity:number|null; occupiedCount?:number}[];
}

export interface RegisteredCell {
 ref: string;
 pieceId: string;
 row: number;
 column: number;
 address: string;
 slotId: string | null;
 reason?: 'model-and-user-agree' | 'user-geometry-inset';
}
export type UserBoardDecision = {
 source: 'user-registration';
 questionKey: string;
 evidenceId: string;
 photoSHA: string;
 taskId: string;
 templateId: string;
 frameSHA: string;
} & (
 | {status:'skipped'}
 | {status:'registered'; corners:GeometryPoint[]; cells:RegisteredCell[]; unresolvedRefs:string[]}
);
export type BoardAnswerInput =
 | {action:'register'; corners:GeometryPoint[]}
 | {action:'skip'|'clear'};
