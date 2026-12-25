export enum TripStatus { Staging = 'Staging', Open = 'Open', PreTrip = "Pre-Trip", PostTrip = "Post-Trip", Complete = "Complete"}
export enum TripClass { A = 'A', B = 'B', C = 'C', D = 'D', E = 'E', F = 'F', G = 'G', H = 'H', I = 'I', J = 'J', Free = 'Z' } //I know this looks silly, plz don't make fun of me
export interface Trip { 
  //Backend fields
  id: number,
  tripName: string, 
  category: string,
  plannedDate: string,
  plannedEndDate: string | null,
  maxSize: number,
  waitlistSize: number | null, //null means an unlimited waitlist
  driversWanted: boolean, //Leaders want student drivers; registered drivers can sign up as one
  class: TripClass | null,
  priceOverride: number | null, 
  sentenceDesc: string | null, 
  blurb: string | null, 
  image: string | null,
  status: TripStatus,
  planningChecklist: string
  //Fields for Frontend convenience
  date: Date | null
}

export enum Role { Leader = 'Leader', Participant = 'Participant', Admin = 'Admin', None = 'None' }
export interface User extends SimpleUser {
  phone: string, 
  driverSeats: number, //Seats in their car, driver's included, if a registered driver; 0 otherwise
  role: Role,
  hasWaiver: boolean,
  tripsLead: number, 
  tripsParticipated: number 
}

export enum TripRole { Leader = 'Leader', Participant = 'Participant', None = 'None' }
export enum SignupStatus { SignedUp = 'Signed Up', Selected = 'Selected', NotSelected = 'Not Selected', Waitlisted = 'Waitlisted', Attended = 'Attended', NoShow = 'No Show' }
export interface TripSignUp {
  tripId: number;
  tripRole: TripRole;
  //Always null for Leader-role signups - the backend nulls participant fields for leaders
  status: SignupStatus | null;
  needPaperwork: boolean | null;
  confirmed: boolean;
  paid: boolean
  waiver: Waiver | null; //Signing it is how a participant confirms
  driver: boolean; //Signed up as a driver
  createdAt: string;
  updatedAt: string;
}

export interface TripWithSignup extends Trip {
  userData: TripSignUp | null,
  participants: TripSignUp[] | null,
  leaders: SimpleUser[],
  waiverKey?: string | null, //Leaders only, from Pre-Trip on: the key in the waiver page's link
}

export interface Waiver {
  signature: string, //The participant's typed full name
  signedAt: string, //ISO timestamp
}

//GET /trip/:id/waivers - the page leaders send the club administrator
export interface TripWaivers {
  tripName: string,
  plannedDate: string,
  plannedEndDate: string | null,
  status: TripStatus,
  participants: (SimpleUser & { waiver: Waiver | null })[],
}

export interface SimpleUser {
  firstName: string,
  lastName: string,
  email: string,
}

export interface TripParticipant extends SimpleUser {
  status: SignupStatus,
  confirmed: boolean,
  paid: boolean,
  waiver: Waiver | null,
  driver: boolean, //Signed up as a driver
  driverSeats: number, //Seats in their car (their registration, not per trip)
}