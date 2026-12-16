export interface Campaign {
  _id: string;
  name: string;
  description: string;
  DM: string;
  players: string[];
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
}

export type CampaignRole = 'DM' | 'Player';

export interface PlayerProfile {
  _id: string;
  displayName: string;
}

export interface RuleSystemSummary {
  _id: string;
  name: string;
}

// Lo que ve cada rol: el Jugador no recibe el código de invitación.
export interface CampaignView {
  _id: string;
  name: string;
  description: string;
  DM: string;
  dmName: string;
  players: string[];
  playerProfiles: PlayerProfile[];
  characters: string[];
  sessions: string[];
  ruleSystem: RuleSystemSummary | null;
  role: CampaignRole;
  inviteCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignListItem extends Campaign {
  characters: string[];
  sessions: string[];
}
