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

// Approved December 14 batch, retained for repeat-safe historical provisioning.
export const currentRollout = {
  id: '2026-12-14',
  accounts: [
    {username:'RionSchulze',role:'manager',center:'C Street',employeeName:'Rion Schulze',allowedCenters:['C Street']},
    {username:'MandiBitterman',role:'trainer',center:'C Street',employeeName:'Mandi Bitterman'},
    {username:'JonnyLipford',role:'manager',center:'Edgewood',employeeName:'Jonny Lipford',allowedCenters:['Edgewood']},
    {username:'ChrisNims',role:'trainer',center:'Edgewood',employeeName:'Chris Nims'},
    {username:'NicoleCarpenter',role:'manager',center:'Grimes',employeeName:'Nicole Carpenter',allowedCenters:['Grimes']},
    {username:'CristalBurkle',role:'trainer',center:'Grimes',employeeName:'Cristal Burkle'},
    {username:'JeffForce',role:'manager',center:'Old Bridge',employeeName:'Jeff Force',allowedCenters:['Old Bridge']},
    {username:'JoanneCavanagh',role:'trainer',center:'Old Bridge',employeeName:'Joanne Cavanagh'},
    {username:'CarrieDyrness',role:'manager',center:'Cranford',employeeName:'Carrie Dyrness',allowedCenters:['Cranford']},
    {username:'AlyssaMiller',role:'trainer',center:'Waukee',employeeName:'Alyssa Miller'},
  ],
};

// Approved December 21 batch. Shared managers use one login for both centers.
export const december21Rollout = {
  id: '2026-12-21',
  accounts: [
    {username:'ScottBeard',role:'manager',center:'Columbus',employeeName:'Scott Beard',allowedCenters:['Columbus']},
    {username:'CathyCaldwell',role:'manager',center:'Peoria',employeeName:'Cathy Caldwell',allowedCenters:['Peoria','East Peoria']},
    {username:'ColleenKelley',role:'manager',center:'Peoria',employeeName:'Colleen Kelley',allowedCenters:['Peoria','East Peoria']},
    {username:'ElvinTorress',role:'manager',center:'Papillion',employeeName:'Elvin Torress',allowedCenters:['Papillion']},
  ],
};

export const approvedRolloutBatches = {
  [currentRollout.id]: currentRollout.accounts,
  [december21Rollout.id]: december21Rollout.accounts,
};
