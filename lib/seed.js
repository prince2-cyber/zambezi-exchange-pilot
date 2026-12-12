'use strict';

const crypto = require('crypto');

// Passwords are hashed the same way the server verifies them.
function hash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return 's1$' + salt + '$' + derived;
}

const PW = 'pilot2026';

const CATEGORIES = [
  'Hotel or lodge',
  'Tour operator',
  'Activity or experience',
  'Transport and transfer',
  'Travel agency',
  'Destination management company',
  'Safari operator',
  'Tourism service provider',
];

const AREAS = [
  'Victoria Falls',
  'Livingstone',
  'Kasane',
  'Chobe',
  'Hwange',
  'Bulawayo',
  'Harare',
  'Maun',
  'Okavango Delta',
];

function daysFromNow(n) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

function createSeed() {
  const now = new Date().toISOString();
  const iso = (n) => new Date(Date.now() - n * 86400000).toISOString();

  const businesses = [
    {
      id: 'bz_kazuma',
      name: 'Kazuma Lodge',
      category: 'Hotel or lodge',
      town: 'Victoria Falls',
      areas: ['Victoria Falls'],
      about:
        'Forty-two rooms and four suites on the Zambezi escarpment. We sell activities and transfers to our in-house guests and need reliable ground partners in peak season.',
      phone: '+263 213 000 101',
      email: 'reservations@kazuma.example',
      website: 'kazuma.example',
      ztaNumber: 'ZTA/VF/HOT/0148',
      verification: { status: 'verified', verifiedAt: iso(120), checkedBy: 'admin' },
      services: [
        { name: 'Bed and breakfast', description: '42 rooms, breakfast included', fromPrice: 180 },
        { name: 'Sunset deck dinner', description: 'Three course dinner, river view', fromPrice: 45 },
      ],
      createdAt: iso(140),
    },
    {
      id: 'bz_drift',
      name: 'Zambezi Drift Tours',
      category: 'Tour operator',
      town: 'Victoria Falls',
      areas: ['Victoria Falls', 'Chobe', 'Kasane'],
      about:
        'Day tours, sunset cruises and Chobe day trips. We work with lodge concierges and independent travel agents on agreed partner rates.',
      phone: '+263 213 000 202',
      email: 'trade@drift.example',
      website: 'drift.example',
      ztaNumber: 'ZTA/VF/TO/0312',
      verification: { status: 'verified', verifiedAt: iso(95), checkedBy: 'admin' },
      services: [
        { name: 'Sunset cruise', description: 'Two hours, drinks included, 60 seats', fromPrice: 55 },
        { name: 'Chobe day trip', description: 'Full day, park fees and lunch', fromPrice: 165 },
      ],
      createdAt: iso(120),
    },
    {
      id: 'bz_skyline',
      name: 'Skyline Air Experiences',
      category: 'Activity or experience',
      town: 'Victoria Falls',
      areas: ['Victoria Falls'],
      about:
        'Helicopter flights over the Falls, 15 and 25 minute circuits. Trade rates for verified partners, seats released weekly.',
      phone: '+263 213 000 303',
      email: 'partners@skyline.example',
      website: 'skyline.example',
      ztaNumber: 'ZTA/VF/ACT/0771',
      verification: { status: 'verified', verifiedAt: iso(80), checkedBy: 'admin' },
      services: [
        { name: 'Falls circuit 15 min', description: 'Three passengers per flight', fromPrice: 150 },
        { name: 'Falls circuit 25 min', description: 'Three passengers per flight', fromPrice: 230 },
      ],
      createdAt: iso(100),
    },
    {
      id: 'bz_nkosi',
      name: 'Nkosi Transfers',
      category: 'Transport and transfer',
      town: 'Victoria Falls',
      areas: ['Victoria Falls', 'Kasane', 'Livingstone'],
      about:
        'Airport transfers, cross-border road transfers to Kasane and Livingstone. Eight vehicles, two 22-seat coaches.',
      phone: '+263 213 000 404',
      email: 'bookings@nkosi.example',
      website: 'nkosi.example',
      ztaNumber: 'ZTA/VF/TRA/0455',
      verification: { status: 'pending', verifiedAt: null, checkedBy: null },
      services: [
        { name: 'Airport transfer', description: 'Per vehicle, up to 6 seats', fromPrice: 35 },
        { name: 'Kasane road transfer', description: 'Per vehicle, border assistance', fromPrice: 180 },
      ],
      inviteCode: 'ZE-VFAL-4K2P',
      createdAt: iso(60),
    },
    {
      id: 'bz_sable',
      name: 'Sable Safari Co.',
      category: 'Safari operator',
      town: 'Victoria Falls',
      areas: ['Hwange', 'Victoria Falls'],
      about:
        'Two to five day Hwange safaris. We need seasonal transfer capacity and lodge partners for shoulder season groups.',
      phone: '+263 213 000 505',
      email: 'trade@sable.example',
      website: 'sable.example',
      ztaNumber: 'ZTA/VF/SAF/0199',
      verification: { status: 'verified', verifiedAt: iso(70), checkedBy: 'admin' },
      services: [
        { name: 'Hwange 3 day safari', description: 'Per person sharing, park fees included', fromPrice: 690 },
      ],
      createdAt: iso(90),
    },
    {
      id: 'bz_cape',
      name: 'Heritage Travel Cape Town',
      category: 'Travel agency',
      town: 'Cape Town',
      areas: ['Victoria Falls', 'Livingstone'],
      about:
        'Outbound Southern Africa agency. We place clients into Victoria Falls every month and need confirmed ground partners and clear commission terms.',
      phone: '+27 21 000 606',
      email: 'trade@heritage.example',
      website: 'heritage.example',
      ztaNumber: 'ZTA/AG/2201',
      verification: { status: 'verified', verifiedAt: iso(50), checkedBy: 'admin' },
      services: [
        { name: 'Itinerary design', description: 'Southern Africa multi-country programmes', fromPrice: 0 },
      ],
      createdAt: iso(60),
    },
    {
      id: 'bz_kiya',
      name: 'Kiya Destination Partners',
      category: 'Destination management company',
      town: 'Victoria Falls',
      areas: ['Victoria Falls', 'Livingstone', 'Kasane'],
      about:
        'DMC handling groups and incentives. Twenty to four hundred guests. Sourcing accommodation, activities and transport on contract rates.',
      phone: '+263 213 000 707',
      email: 'sourcing@kiya.example',
      website: 'kiya.example',
      ztaNumber: 'ZTA/VF/DMC/0088',
      verification: { status: 'verified', verifiedAt: iso(40), checkedBy: 'admin' },
      services: [
        { name: 'Group programme management', description: 'Full ground handling', fromPrice: 0 },
      ],
      createdAt: iso(45),
    },
    {
      id: 'bz_village',
      name: 'Village Walk Experiences',
      category: 'Activity or experience',
      town: 'Victoria Falls',
      areas: ['Victoria Falls'],
      about:
        'Community and cultural walks with local guides. Small groups, high margins for partners, good for guests who want something beyond the river.',
      phone: '+263 213 000 808',
      email: 'hello@villagewalk.example',
      website: 'villagewalk.example',
      ztaNumber: 'ZTA/VF/ACT/0902',
      verification: { status: 'verified', verifiedAt: iso(35), checkedBy: 'admin' },
      services: [
        { name: 'Village walk', description: 'Three hours, guide and community fee', fromPrice: 40 },
      ],
      createdAt: iso(40),
    },
    {
      id: 'bz_river',
      name: 'Riverbend Houseboats',
      category: 'Tourism service provider',
      town: 'Kasane',
      areas: ['Chobe', 'Kasane'],
      about:
        'Two houseboats on the Chobe river. Sell to Victoria Falls lodges and agencies for overnight products.',
      phone: '+267 71 000 909',
      email: 'trade@riverbend.example',
      website: 'riverbend.example',
      ztaNumber: 'BTA/CH/0097',
      verification: { status: 'verified', verifiedAt: iso(30), checkedBy: 'admin' },
      services: [
        { name: 'Overnight houseboat', description: 'Per person sharing, all meals', fromPrice: 210 },
      ],
      createdAt: iso(35),
    },
  ];

  const users = [
    {
      id: 'u_admin',
      businessId: 'bz_kazuma',
      name: 'Pilot admin',
      email: 'admin@zambeziexchange.co',
      passwordHash: hash(PW),
      role: 'admin',
      title: 'Network administration',
    },
    {
      id: 'u_kazuma',
      businessId: 'bz_kazuma',
      name: 'Tendai Moyo',
      email: 'tendai@kazuma.example',
      passwordHash: hash(PW),
      role: 'owner',
      title: 'General manager',
    },
    {
      id: 'u_drift',
      businessId: 'bz_drift',
      name: 'Rudo Chuma',
      email: 'rudo@drift.example',
      passwordHash: hash(PW),
      role: 'owner',
      title: 'Trade manager',
    },
    {
      id: 'u_skyline',
      businessId: 'bz_skyline',
      name: 'Peter Ncube',
      email: 'peter@skyline.example',
      passwordHash: hash(PW),
      role: 'owner',
      title: 'Commercial manager',
    },
    {
      id: 'u_nkosi',
      businessId: 'bz_nkosi',
      name: 'Grace Dube',
      email: 'grace@nkosi.example',
      passwordHash: hash(PW),
      role: 'owner',
      title: 'Owner',
    },
    {
      id: 'u_heritage',
      businessId: 'bz_cape',
      name: 'Ann de Villiers',
      email: 'ann@heritage.example',
      passwordHash: hash(PW),
      role: 'owner',
      title: 'Product manager',
    },
    {
      id: 'u_kiya',
      businessId: 'bz_kiya',
      name: 'Farai Nyoni',
      email: 'farai@kiya.example',
      passwordHash: hash(PW),
      role: 'owner',
      title: 'Sourcing lead',
    },
  ];

  const opportunities = [
    {
      id: 'op_1',
      businessId: 'bz_kazuma',
      title: 'Reliable safari operator for Hwange day trips',
      category: 'Safari operator',
      need:
        'Guests ask for Hwange day trips at the concierge desk and we currently turn them away in peak season. We need a partner who can take 2 to 6 guests with 48 hours notice, invoice us monthly on agreed commission.',
      areas: ['Hwange'],
      dateFrom: daysFromNow(14),
      dateTo: daysFromNow(120),
      pax: 6,
      status: 'open',
      createdAt: iso(6),
    },
    {
      id: 'op_2',
      businessId: 'bz_kiya',
      title: '40-seat boat for corporate group, 12 January',
      category: 'Activity or experience',
      need:
        'Group of 40 arriving for a two night incentive. Need a private boat, drinks and snacks, 17:00 to 19:30. Confirmation needed by 20 December with a written rate.',
      areas: ['Victoria Falls'],
      dateFrom: daysFromNow(30),
      dateTo: daysFromNow(30),
      pax: 40,
      status: 'open',
      createdAt: iso(3),
    },
    {
      id: 'op_3',
      businessId: 'bz_cape',
      title: 'Accommodation block for 12 guests, September',
      category: 'Hotel or lodge',
      need:
        'Repeat agency client needs 6 twin rooms for 4 nights in September, bed and breakfast, with 15% agent commission and a 30 day payment term.',
      areas: ['Victoria Falls'],
      dateFrom: daysFromNow(200),
      dateTo: daysFromNow(204),
      pax: 12,
      status: 'open',
      createdAt: iso(9),
    },
    {
      id: 'op_4',
      businessId: 'bz_drift',
      title: 'Unused sunset cruise seats, Tuesdays and Thursdays',
      category: 'Activity or experience',
      need:
        'We run a 60 seat boat and often leave with 25 to 35 guests on Tuesday and Thursday departures. Offering released seats to lodges at 20% commission, same day confirmation.',
      areas: ['Victoria Falls'],
      dateFrom: daysFromNow(1),
      dateTo: daysFromNow(60),
      pax: 20,
      status: 'open',
      createdAt: iso(2),
    },
  ];

  const responses = [
    {
      id: 'rs_1',
      opportunityId: 'op_1',
      businessId: 'bz_sable',
      message:
        'We can cover Hwange day trips from your lodge with 36 hours notice. Two licensed guides, closed vehicle, park fees billed at cost. Commission 12% to you.',
      ratePerPerson: 195,
      status: 'sent',
      createdAt: iso(4),
    },
    {
      id: 'rs_2',
      opportunityId: 'op_4',
      businessId: 'bz_village',
      message:
        'We can package your released cruise seats with a village walk the same morning. Combined rate 78 per person, 20% to you as offered.',
      ratePerPerson: 78,
      status: 'sent',
      createdAt: iso(1),
    },
  ];

  const capacity = [
    {
      id: 'cp_1',
      businessId: 'bz_skyline',
      title: 'Helicopter seats, 15 minute circuit',
      service: 'Falls circuit 15 min',
      dateFrom: daysFromNow(2),
      dateTo: daysFromNow(16),
      seats: 18,
      partnerRate: 118,
      publicRate: 150,
      notes: 'Morning departures 07:00 to 10:00. Minimum two passengers per flight. Weight limit applies.',
      expiresAt: daysFromNow(16),
      status: 'posted',
      createdAt: iso(2),
    },
    {
      id: 'cp_2',
      businessId: 'bz_drift',
      title: 'Chobe day trip seats, week of 20 December',
      service: 'Chobe day trip',
      dateFrom: daysFromNow(8),
      dateTo: daysFromNow(14),
      seats: 12,
      partnerRate: 132,
      publicRate: 165,
      notes: 'Includes park fees, lunch and border assistance. Passports required. Requests confirmed within 4 hours.',
      expiresAt: daysFromNow(7),
      status: 'posted',
      createdAt: iso(1),
    },
    {
      id: 'cp_3',
      businessId: 'bz_river',
      title: 'Houseboat cabins, Chobe, January',
      service: 'Overnight houseboat',
      dateFrom: daysFromNow(20),
      dateTo: daysFromNow(50),
      seats: 8,
      partnerRate: 168,
      publicRate: 210,
      notes: 'Four cabins, two guests each. Includes meals and one game cruise per day.',
      expiresAt: daysFromNow(45),
      status: 'posted',
      createdAt: iso(1),
    },
  ];

  const requests = [
    {
      id: 'rq_1',
      capacityId: 'cp_1',
      businessId: 'bz_kazuma',
      pax: 4,
      notes: 'Two couples, 24 December, prefer 08:00 departure.',
      status: 'requested',
      createdAt: iso(1),
      decidedAt: null,
    },
    {
      id: 'rq_2',
      capacityId: 'cp_2',
      businessId: 'bz_kazuma',
      pax: 6,
      notes: 'Family of six, 9 January departure.',
      status: 'confirmed',
      createdAt: iso(3),
      decidedAt: iso(3),
    },
  ];

  const invites = [
    {
      id: 'inv_1',
      code: 'ZE-VFAL-4K2P',
      note: 'Nkosi Transfers, referred by Kazuma Lodge',
      email: 'grace@nkosi.example',
      createdBy: 'admin@zambeziexchange.co',
      createdAt: iso(60),
      usedAt: iso(60),
      usedByBusinessId: 'bz_nkosi',
      revokedAt: null,
    },
    {
      id: 'inv_2',
      code: 'ZE-KASA-9M3T',
      note: 'Kasane ground handler, met at the trade show',
      email: null,
      createdBy: 'admin@zambeziexchange.co',
      createdAt: iso(5),
      usedAt: null,
      usedByBusinessId: null,
      revokedAt: null,
    },
  ];

  return {
    version: 1,
    createdAt: now,
    categories: CATEGORIES,
    areas: AREAS,
    businesses,
    users,
    opportunities,
    responses,
    capacity,
    requests,
    invites,
    sessions: {},
    audit: [
      {
        id: 'a_seed',
        actorUserId: null,
        businessId: null,
        action: 'seed',
        detail: 'Pilot workspace created with sample data.',
        at: now,
      },
    ],
  };
}

module.exports = { createSeed, hash, CATEGORIES, AREAS, DEMO_PASSWORD: PW };
