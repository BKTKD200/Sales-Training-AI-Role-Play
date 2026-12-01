// Approved rollout roster. Existing employee labels preserve historical attribution.
export const initialAccounts = [
  {username:'BenMickulas',legacyUsername:'ben',email:'ben@fitfranchisebrands.com',role:'admin'},
  {username:'BryanKlein',legacyUsername:'bryan',email:'bryan@fitfranchisebrands.com',role:'admin',center:'Test',employeeName:'Bryan K.'},
  {username:'HayleyGuerra',legacyUsername:'hayley',email:'hayley@fitfranchisebrands.com',role:'admin',center:'HQ',employeeName:'Hayley'},
  {username:'TonyFerrao',legacyUsername:'tony',email:'tony@fitfranchisebrands.com',role:'admin',center:'HQ',employeeName:'Tony'},
  {username:'CharlieTaylor',legacyUsername:'charlie',email:'charlie@fitfranchisebrands.com',role:'manager',center:'Marlboro',employeeName:'Charlie T.',allowedCenters:['Marlboro','Manalapan','Freehold']},
  {username:'JenniferNietupski',legacyUsername:'jennifer',email:'jnietupski@themaxchallenge.com',role:'trainer',center:'Freehold',employeeName:'Jenn N.'},
  {username:'MaryValinotti',legacyUsername:'mary',email:'mvalinotti@themaxchallenge.com',role:'trainer',center:'Manalapan',employeeName:'Mary V.'},
  {username:'ShannonFrick',legacyUsername:'shannon',email:'shannon@themaxchallenge.com',role:'trainer',center:'Fairless Hills',employeeName:'Shannon'},
  {username:'PaulAllegro',legacyUsername:'paul',email:'paul@themaxchallenge.com',role:'trainer',center:'Hillsboro',employeeName:'Paul'},
];

// Approved December rollout. Passwords are generated on the server, never in source.
export const rolloutAccounts = [
  {username:'AmandaWalsh',role:'manager',center:'Woodbridge',employeeName:'Amanda Walsh',allowedCenters:['Woodbridge']},
  {username:'TinaArmenti',role:'trainer',center:'Woodbridge',employeeName:'Tina Armenti'},
  {username:'ChrisPomo',role:'manager',center:'Bay Ridge',employeeName:'Chris Pomo',allowedCenters:['Bay Ridge']},
  {username:'DaniellePomo',role:'manager',center:'Bay Ridge',employeeName:'Danielle Pomo',allowedCenters:['Bay Ridge']},
  {username:'ShubhraPareek',role:'manager',center:'Lawrenceville/Pennington',employeeName:'Shubhra Pareek',allowedCenters:['Lawrenceville/Pennington']},
  {username:'DavidKoury',role:'manager',center:'Pine Brook',employeeName:'David Koury',allowedCenters:['Pine Brook']},
  {username:'TamikoHongo',role:'manager',center:'Eden Prairie',employeeName:'Tamiko Hongo',allowedCenters:['Eden Prairie']},
  {username:'KrystalPaige',role:'trainer',center:'Eden Prairie',employeeName:'Krystal Paige'},
  {username:'SharlynWaterman',role:'manager',center:'Dubuque',employeeName:'Sharlyn Waterman',allowedCenters:['Dubuque']},
  {username:'RachelBaggot',role:'trainer',center:'Dubuque',employeeName:'Rachel Baggot'},
];
