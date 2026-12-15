import { InspectionTemplateKind } from './entities/inspection-template.entity';
import { InspectionItemAnswerType } from './entities/inspection-template-item.entity';

export type EquipmentTypeSeed = {
  seedKey: string;
  name: string;
  description: string;
};

export type StarterItemSeed = {
  prompt: string;
  guidance: string;
  answerType?: InspectionItemAnswerType;
  required?: boolean;
  unit?: string;
  minValue?: number;
  maxValue?: number;
};

export type StarterSectionSeed = {
  title: string;
  items: StarterItemSeed[];
};

export type StarterTemplateSeed = {
  seedKey: string;
  name: string;
  kind: InspectionTemplateKind;
  equipmentTypeSeedKeys?: string[];
  clauseRefs?: string[];
  sections: StarterSectionSeed[];
};

export const EQUIPMENT_TYPES_SEED: EquipmentTypeSeed[] = [
  {
    "seedKey": "ladder",
    "name": "Ladder",
    "description": "Portable ladders used for work at height."
  },
  {
    "seedKey": "fall_protection_harness",
    "name": "Fall protection harness",
    "description": "Full-body harness and associated connectors."
  },
  {
    "seedKey": "first_aid_kit",
    "name": "First aid kit",
    "description": "Workplace first aid kit per Ontario Reg. 1101."
  },
  {
    "seedKey": "eyewash_station",
    "name": "Eyewash station",
    "description": "Emergency eyewash or shower equipment."
  },
  {
    "seedKey": "fire_extinguisher",
    "name": "Fire extinguisher",
    "description": "Portable fire extinguisher."
  },
  {
    "seedKey": "forklift",
    "name": "Forklift",
    "description": "Lift truck for pre-use inspection."
  },
  {
    "seedKey": "electrical_panel",
    "name": "Electrical panel",
    "description": "Electrical distribution panel or room."
  },
  {
    "seedKey": "aed",
    "name": "AED",
    "description": "Automated external defibrillator where required."
  },
  {
    "seedKey": "lifting_device",
    "name": "Lifting device",
    "description": "Cranes, hoists and slings under lifting regulation."
  }
] as EquipmentTypeSeed[];

export const STARTER_TEMPLATES: StarterTemplateSeed[] = [
  {
    seedKey: "general_workplace",
    name: "General workplace inspection",
    kind: InspectionTemplateKind.GENERAL,
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Housekeeping and walkways",
        items: [
          { prompt: "Walkways are clear of trip hazards", guidance: "Check aisles, stairs and exits for clutter, cords and debris." },
          { prompt: "Floors are clean and dry where practicable", guidance: "Look for spills, leaks and damaged flooring." },
          { prompt: "Waste and scrap are collected regularly", guidance: "Bins should not overflow; combustible waste stored safely." },
        ],
      },
      {
        title: "Lighting and ventilation",
        items: [
          { prompt: "Lighting is adequate for the work", guidance: "Report dark areas, burned-out lamps or glare issues." },
          { prompt: "Ventilation appears adequate for contaminants present", guidance: "Note strong odours, visible dust or discomfort reported by workers." },
          { prompt: "Lighting check 3", guidance: "Review lighting condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Fire and emergency",
        items: [
          { prompt: "Exits and exit routes are unobstructed", guidance: "Doors must open and paths must stay clear per fire code expectations." },
          { prompt: "Emergency lighting or signage is visible where provided", guidance: "Check bulbs and signs on exit paths." },
          { prompt: "Fire check 3", guidance: "Review fire condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Electrical",
        items: [
          { prompt: "Panels and junction boxes have covers in place", guidance: "No missing knockouts or exposed live parts." },
          { prompt: "Cords and plugs are in good condition", guidance: "Look for fraying, damaged plugs or improper daisy-chaining." },
          { prompt: "Electrical check 3", guidance: "Review electrical condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Machinery and tools",
        items: [
          { prompt: "Guards are in place on moving parts", guidance: "Do not operate; report missing or bypassed guards." },
          { prompt: "Lockout tags or devices are available where required", guidance: "Verify LOTO kits are accessible at energy isolation points." },
          { prompt: "Machinery check 3", guidance: "Review machinery condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Chemicals and WHMIS labels",
        items: [
          { prompt: "Containers have WHMIS supplier labels or workplace labels", guidance: "Unlabelled containers must be identified or removed." },
          { prompt: "SDSs are accessible for products in use", guidance: "Confirm SDS binder or electronic access works." },
          { prompt: "WHMIS check 3", guidance: "Review whmis condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Postings",
        items: [
          { prompt: "Required OH&S postings are displayed", guidance: "Health and Safety at Work poster, policy and JHSC names where applicable." },
          { prompt: "First aid attendant names or roster is posted", guidance: "Match posting to current certified workers on site." },
          { prompt: "Postings check 3", guidance: "Review postings condition 3 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "jhsc_monthly",
    name: "JHSC monthly workplace inspection",
    kind: InspectionTemplateKind.JHSC_MONTHLY,
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Area and activities seen",
        items: [
          { prompt: "Area inspected is identified and matches the schedule", guidance: "Record building, floor and zone covered this month." },
          { prompt: "Activities observed are typical for this area", guidance: "Note any unusual tasks or contractors present." },
        ],
      },
      {
        title: "Hazards observed",
        items: [
          { prompt: "No new uncontrolled hazards were seen", guidance: "Document deficiencies and risk level for follow-up." },
          { prompt: "Traffic and pedestrian separation is adequate", guidance: "Watch for vehicles, pedestrians and blind corners." },
        ],
      },
      {
        title: "Previous recommendations followed up",
        items: [
          { prompt: "Open recommendations from last inspection were reviewed", guidance: "Verify actions completed or note ongoing items." },
          { prompt: "Follow-up check 2", guidance: "Review follow-up condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Worker comments",
        items: [
          { prompt: "Workers had opportunity to raise concerns", guidance: "Summarize comments without identifying individuals unless consented." },
          { prompt: "Worker check 2", guidance: "Review worker condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Inspector sign-off",
        items: [
          { prompt: "Inspector confirms the inspection is complete", guidance: "JHSC member or health and safety representative signing off.", answerType: InspectionItemAnswerType.SIGNATURE, required: true },
          { prompt: "Date and area covered are recorded", guidance: "Supports annual coverage that every part of the workplace is inspected." },
        ],
      },
    ],
  },
  {
    seedKey: "ladders",
    name: "Ladder inspection",
    kind: InspectionTemplateKind.EQUIPMENT,
    equipmentTypeSeedKeys: ["ladder"],
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Condition",
        items: [
          { prompt: "Rungs and side rails are straight and undamaged", guidance: "Reject bent, cracked or rotted ladders." },
          { prompt: "Feet and anti-slip pads are present", guidance: "Replace missing or worn feet." },
          { prompt: "Condition check 3", guidance: "Review condition condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Labels and rating",
        items: [
          { prompt: "Duty rating label is legible", guidance: "Load rating must match intended use." },
          { prompt: "Label check 2", guidance: "Review label condition 2 and note deficiencies for follow-up." },
          { prompt: "Label check 3", guidance: "Review label condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Set-up and use",
        items: [
          { prompt: "Ladder angle and extension look appropriate", guidance: "Observe setup; correct misuse during inspection." },
          { prompt: "Setup check 2", guidance: "Review setup condition 2 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "fall_protection",
    name: "Fall protection inspection",
    kind: InspectionTemplateKind.EQUIPMENT,
    equipmentTypeSeedKeys: ["fall_protection_harness"],
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Harness",
        items: [
          { prompt: "Webbing has no cuts, burns or fraying", guidance: "Remove damaged harness from service." },
          { prompt: "Buckles and D-rings function correctly", guidance: "Check corrosion and deformation." },
          { prompt: "Harness check 3", guidance: "Review harness condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Lanyard and connectors",
        items: [
          { prompt: "Snap hooks and carabiners are self-closing", guidance: "Verify incompatible connections are not used." },
          { prompt: "Lanyard check 2", guidance: "Review lanyard condition 2 and note deficiencies for follow-up." },
          { prompt: "Lanyard check 3", guidance: "Review lanyard condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Anchors",
        items: [
          { prompt: "Anchor points meet manufacturer and program requirements", guidance: "Confirm anchor is rated for fall arrest loads." },
          { prompt: "Anchor check 2", guidance: "Review anchor condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Rescue plan",
        items: [
          { prompt: "Rescue procedure is known to users at this location", guidance: "Suspended worker rescue must be planned before work at height." },
          { prompt: "Rescue check 2", guidance: "Review rescue condition 2 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "first_aid_kit",
    name: "First aid kit inspection",
    kind: InspectionTemplateKind.EMERGENCY_EQUIPMENT,
    equipmentTypeSeedKeys: ["first_aid_kit"],
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Contents per Reg. 1101 kit list",
        items: [
          { prompt: "Required kit supplies for this workplace size are present", guidance: "Compare to Ontario Reg. 1101 schedule for your worker count." },
          { prompt: "Contents check 2", guidance: "Review contents condition 2 and note deficiencies for follow-up." },
          { prompt: "Contents check 3", guidance: "Review contents condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Condition",
        items: [
          { prompt: "Sterile items are sealed and within date", guidance: "Replace expired dressings and medications if stocked." },
          { prompt: "Condition check 2", guidance: "Review condition condition 2 and note deficiencies for follow-up." },
          { prompt: "Condition check 3", guidance: "Review condition condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Posting and inspection card",
        items: [
          { prompt: "Inspection card is attached and signed quarterly", guidance: "Reg. 1101 expects quarterly kit checks recorded on the card." },
          { prompt: "Card check 2", guidance: "Review card condition 2 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "eyewash",
    name: "Eyewash station inspection",
    kind: InspectionTemplateKind.EMERGENCY_EQUIPMENT,
    equipmentTypeSeedKeys: ["eyewash_station"],
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Access",
        items: [
          { prompt: "Path to eyewash is unobstructed within 10 seconds travel", guidance: "Keep access clear; no locked doors without provisions." },
          { prompt: "Access check 2", guidance: "Review access condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Flow and temperature",
        items: [
          { prompt: "Flushing fluid temperature (°C)", guidance: "Tepid water typically 16–38 °C for extended flushing comfort.", answerType: InspectionItemAnswerType.NUMBER, required: true, unit: "°C", minValue: 16, maxValue: 38 },
          { prompt: "Both eyes can be flushed simultaneously", guidance: "Activate briefly; verify flow pattern and pressure." },
        ],
      },
      {
        title: "Weekly activation",
        items: [
          { prompt: "Weekly activation test is logged", guidance: "Document activation per manufacturer for plumbed units." },
          { prompt: "Weekly check 2", guidance: "Review weekly condition 2 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "fire_extinguisher",
    name: "Fire extinguisher inspection",
    kind: InspectionTemplateKind.EMERGENCY_EQUIPMENT,
    equipmentTypeSeedKeys: ["fire_extinguisher"],
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Location and access",
        items: [
          { prompt: "Extinguisher is visible and mounted correctly", guidance: "Signage and height should allow quick access." },
          { prompt: "Location check 2", guidance: "Review location condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Pressure gauge",
        items: [
          { prompt: "Gauge needle is in the green operable range", guidance: "Service or replace if under- or over-charged." },
          { prompt: "Gauge check 2", guidance: "Review gauge condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Seal and tag",
        items: [
          { prompt: "Monthly check tag is current", guidance: "Ontario fire code expects monthly visual checks recorded." },
          { prompt: "Tag check 2", guidance: "Review tag condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Physical condition",
        items: [
          { prompt: "Hose, horn and body are undamaged", guidance: "Report corrosion, dents or missing parts." },
          { prompt: "Condition check 2", guidance: "Review condition condition 2 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "forklift_pre_use",
    name: "Forklift pre-use inspection",
    kind: InspectionTemplateKind.EQUIPMENT,
    equipmentTypeSeedKeys: ["forklift"],
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Visual checks",
        items: [
          { prompt: "Tires, forks and mast show no obvious damage", guidance: "Look for cracks, leaks and bent forks." },
          { prompt: "Overhead guard is secure", guidance: "Do not operate if guard is missing." },
          { prompt: "Visual check 3", guidance: "Review visual condition 3 and note deficiencies for follow-up." },
          { prompt: "Visual check 4", guidance: "Review visual condition 4 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Fluids",
        items: [
          { prompt: "No leaks under the truck", guidance: "Check oil, fuel and hydraulic leaks before use." },
          { prompt: "Fluids check 2", guidance: "Review fluids condition 2 and note deficiencies for follow-up." },
          { prompt: "Fluids check 3", guidance: "Review fluids condition 3 and note deficiencies for follow-up." },
          { prompt: "Fluids check 4", guidance: "Review fluids condition 4 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Operational checks",
        items: [
          { prompt: "Horn, lights and alarms work", guidance: "Test before entering traffic areas." },
          { prompt: "Brakes and steering respond correctly", guidance: "Perform a slow-speed functional check in a clear area." },
          { prompt: "Operational check 3", guidance: "Review operational condition 3 and note deficiencies for follow-up." },
          { prompt: "Operational check 4", guidance: "Review operational condition 4 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Operator sign-off",
        items: [
          { prompt: "Operator completes pre-use check before shift", guidance: "Operator remains responsible for safe use after inspection.", answerType: InspectionItemAnswerType.SIGNATURE, required: true },
          { prompt: "Operator check 2", guidance: "Review operator condition 2 and note deficiencies for follow-up." },
          { prompt: "Operator check 3", guidance: "Review operator condition 3 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "electrical",
    name: "Electrical area inspection",
    kind: InspectionTemplateKind.GENERAL,
    equipmentTypeSeedKeys: ["electrical_panel"],
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Panels and clearances",
        items: [
          { prompt: "Clear working space in front of panels (≈1 m)", guidance: "Storage must not block access to breakers." },
          { prompt: "Panel check 2", guidance: "Review panel condition 2 and note deficiencies for follow-up." },
          { prompt: "Panel check 3", guidance: "Review panel condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Cords and plugs",
        items: [
          { prompt: "Extension cords are rated for use and undamaged", guidance: "No staples, pinched cords or missing ground pins." },
          { prompt: "Cord check 2", guidance: "Review cord condition 2 and note deficiencies for follow-up." },
          { prompt: "Cord check 3", guidance: "Review cord condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "GFCI",
        items: [
          { prompt: "GFCI protection where required is present and tested", guidance: "Press test button monthly on portable and fixed GFCIs." },
          { prompt: "GFCI check 2", guidance: "Review gfci condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Lockout points",
        items: [
          { prompt: "Energy isolation points are labelled", guidance: "Verify LOTO procedures match installed equipment." },
          { prompt: "Lockout check 2", guidance: "Review lockout condition 2 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "office",
    name: "Office workplace inspection",
    kind: InspectionTemplateKind.GENERAL,
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Workstations and ergonomics",
        items: [
          { prompt: "Chairs and monitors are adjustable and in good repair", guidance: "Encourage neutral postures and report discomfort early." },
          { prompt: "Ergonomics check 2", guidance: "Review ergonomics condition 2 and note deficiencies for follow-up." },
          { prompt: "Ergonomics check 3", guidance: "Review ergonomics condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Walkways",
        items: [
          { prompt: "Cords and boxes do not block office aisles", guidance: "Keep trip hazards out of pedestrian paths." },
          { prompt: "Walkway check 2", guidance: "Review walkway condition 2 and note deficiencies for follow-up." },
          { prompt: "Walkway check 3", guidance: "Review walkway condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Electrical",
        items: [
          { prompt: "Power bars are not overloaded", guidance: "Avoid chaining strips; use approved devices only." },
          { prompt: "Electrical check 2", guidance: "Review electrical condition 2 and note deficiencies for follow-up." },
          { prompt: "Electrical check 3", guidance: "Review electrical condition 3 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Emergency exits",
        items: [
          { prompt: "Exit routes from office areas remain clear", guidance: "Furniture and files must not block doors." },
          { prompt: "Exit check 2", guidance: "Review exit condition 2 and note deficiencies for follow-up." },
          { prompt: "Exit check 3", guidance: "Review exit condition 3 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
  {
    seedKey: "telework",
    name: "Telework / home office check-in",
    kind: InspectionTemplateKind.GENERAL,
    clauseRefs: ['iso-45001:9.1.1', 'cor:9'],
    sections: [
      {
        title: "Workspace and ergonomics",
        items: [
          { prompt: "Dedicated workspace allows neutral posture", guidance: "Worker adjusts chair, screen height and lighting." },
          { prompt: "Workspace check 2", guidance: "Review workspace condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Electrical and fire",
        items: [
          { prompt: "Cords and heaters are used safely", guidance: "No damaged cords; heaters away from combustibles." },
          { prompt: "Electrical check 2", guidance: "Review electrical condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Communication and check-ins",
        items: [
          { prompt: "Worker knows how to report hazards and incidents remotely", guidance: "Confirm contact path to supervisor and JHSC if applicable." },
          { prompt: "Communication check 2", guidance: "Review communication condition 2 and note deficiencies for follow-up." },
        ],
      },
      {
        title: "Worker signature",
        items: [
          { prompt: "Worker confirms home workspace review", guidance: "Worker attests they reviewed ergonomic and safety basics.", answerType: InspectionItemAnswerType.SIGNATURE, required: true },
          { prompt: "Signature check 2", guidance: "Review signature condition 2 and note deficiencies for follow-up." },
        ],
      },
    ],
  },
];
