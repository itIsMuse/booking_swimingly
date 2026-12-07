import { NextResponse } from "next/server";
import { connectToDB } from "@/lib/db";

import Curriculum from "@/lib/models/Curriculum";
import CurriculumVersion from "@/lib/models/CurriculumVersion";

const equipment = {
  twoNoodles: {
    name: "Two noodles",
    placement: "One noodle under each arm.",
    purpose: "Provides strong upper-body support while the learner develops horizontal position and confidence.",
  },
  oneNoodle: {
    name: "One noodle",
    placement: "One noodle under the arms.",
    purpose: "Reduces support while retaining confidence.",
  },
  poolBuoy: {
    name: "Pool buoy",
    placement: "Under or at the thighs as specified by the drill.",
    purpose: "Supports the lower body while position, propulsion or upper-body movement is developed.",
  },
  board: {
    name: "Board",
    placement: "Held horizontally in front.",
    purpose: "Provides a stable front reference for alignment, head position and drills.",
  },
  noEquipment: {
    name: "No equipment",
    placement: "Learner swims without external support.",
    purpose: "Tests whether the movement has transferred to independent swimming.",
  },
  goggleCase: {
    name: "Goggle case",
    placement: "Held in front during selected breathing drills.",
    purpose: "Provides a smaller reference/support before complete removal of equipment.",
  },
  smallNoodle: {
    name: "Small noodle",
    placement: "Around the waist or as specified.",
    purpose: "Provides reduced flotation support while increasing independent movement.",
  },
  largeNoodle: {
    name: "Large noodle",
    placement: "Under the arms or around the waist as specified.",
    purpose: "Provides flotation support during early propulsion work.",
  },
};

const under5Levels = [
  {
    levelKey: "water_familiarization",
    order: 1,
    name: "Water Familiarization",
    objective:
      "Establish comfort, observe temperament and introduce safe pool behaviour.",
    achievementCriteria: [
      "Child responds positively to the pool environment.",
      "Child begins kicking voluntarily.",
      "Child progresses toward safer independent pool entry.",
      "Child can use an appropriate pool exit method.",
      "Child understands the permission-before-touching-water rule.",
    ],
    skills: [
      {
        skillKey: "pool_environment_familiarization",
        order: 1,
        name: "Pool Environment Familiarization",
        description:
          "Develop comfort with the pool environment while the coach observes temperament and response to water.",
        achievementStandard: [
          "Child remains sufficiently calm and engaged.",
          "Child begins responding positively to the water environment.",
          "Child begins kicking voluntarily.",
        ],
        coachingCues: [
          "Observe temperament.",
          "Keep exposure gradual and predictable.",
          "Allow the child to adapt before increasing challenge.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "edge_familiarization_kicking",
            order: 1,
            name: "Pool-Edge Familiarization and Kicking",
            instructions:
              "Allow the child to become familiar with the pool edge. Coach may hold the child on the shoulders and assist the legs through kicking while observing the child's response.",
            equipment: [],
            coachingCues: [
              "Observe the child's response to water.",
              "Assist movement without forcing the child.",
              "Look for voluntary kicking.",
            ],
            progressionGoal:
              "Child begins kicking voluntarily and can progress toward independent participation.",
            achievementCriteria: [
              "Child tolerates the pool environment.",
              "Child begins voluntary kicking.",
            ],
          },
        ],
      },
      {
        skillKey: "safe_pool_entry",
        order: 2,
        name: "Safe Pool Entry",
        description:
          "Develop a safe and increasingly independent method of entering the pool.",
        achievementStandard: [
          "Child observes the coach's entry.",
          "Child attempts entry with appropriate assistance.",
          "Child progresses toward reduced assistance.",
        ],
        coachingCues: [
          "Coach enters first.",
          "Control the child's movement during early attempts.",
          "Reduce assistance progressively.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "assisted_pool_entry",
            order: 1,
            name: "Assisted Pool Entry",
            instructions:
              "Coach enters the water first and assists the child with the initial entry. Repeat with reduced assistance as appropriate.",
            equipment: [],
            coachingCues: [
              "Keep the entry controlled.",
              "Reduce assistance gradually.",
              "Never rush the child.",
            ],
            progressionGoal: "Progress toward independent entry.",
            achievementCriteria: [
              "Child attempts the entry willingly.",
              "Child requires progressively less assistance.",
            ],
          },
        ],
      },
      {
        skillKey: "safe_pool_exit",
        order: 3,
        name: "Safe Pool Exit",
        description:
          "Teach the child to leave the pool using a ladder or an appropriate no-ladder exit.",
        achievementStandard: [
          "Child can use a ladder appropriately when available.",
          "Child can progress through the no-ladder exit sequence with reduced assistance.",
        ],
        coachingCues: [
          "Elbow to edge.",
          "Second elbow to edge.",
          "Pull until belly reaches the edge.",
          "Bring knees onto poolside.",
          "Pull body out.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "no_ladder_pool_exit",
            order: 1,
            name: "No-Ladder Pool Exit",
            instructions:
              "Place one elbow on the edge, then the second elbow. Pull until the belly reaches the edge, bring the knees onto the poolside and pull the body out.",
            equipment: [],
            coachingCues: [
              "Use the edge as the main support.",
              "Move one body part at a time.",
              "Coach closely for safety.",
            ],
            progressionGoal: "Child exits the pool without assistance.",
            achievementCriteria: [
              "Child can perform the sequence with reduced assistance.",
              "Child can independently exit when developmentally ready.",
            ],
          },
        ],
      },
      {
        skillKey: "permission_before_water",
        order: 4,
        name: "Permission Before Touching Water",
        description:
          "Establish the foundational Swimingly rule that the child must ask for permission before touching the water.",
        achievementStandard: [
          "Child waits for permission before touching or entering the water.",
        ],
        coachingCues: [
          "Use the same safety expectation consistently.",
          "Reinforce permission before every relevant water interaction.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "permission_rule_practice",
            order: 1,
            name: "Permission Rule Practice",
            instructions:
              "Practise waiting for the coach's permission before touching or entering the water.",
            equipment: [],
            coachingCues: [
              "Be consistent.",
              "Praise appropriate waiting.",
              "Keep the safety rule clear.",
            ],
            progressionGoal: "Child follows the permission-before-water rule consistently.",
            achievementCriteria: [
              "Child waits for permission before touching the water.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "water_confidence",
    order: 2,
    name: "Water Confidence",
    objective:
      "Develop predictable water exposure, confidence and breath control.",
    achievementCriteria: [
      "Child tolerates gradual water exposure.",
      "Child remains calm during appropriate exposure.",
      "Child avoids inhaling water and repeated coughing.",
      "Child progresses toward approximately three seconds of breath holding.",
    ],
    skills: [
      {
        skillKey: "water_exposure",
        order: 1,
        name: "Progressive Water Exposure",
        description:
          "Introduce water to the face gradually using predictable exposure.",
        achievementStandard: [
          "Child tolerates water exposure.",
          "Child remains sufficiently calm.",
          "Exposure can be increased progressively.",
        ],
        coachingCues: [
          "Begin with the coach's palms.",
          "Progress to a small cup or goggle case.",
          "Use predictable cues.",
          "Do not force exposure.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "face_water_exposure",
            order: 1,
            name: "Face Water Exposure",
            instructions:
              "Pour water onto the child's face using the coach's palms. Progress to a small cup or goggle case after adaptation.",
            equipment: [],
            coachingCues: [
              "Keep exposure gradual.",
              "Watch breathing and emotional response.",
              "Progress only when adapted.",
            ],
            progressionGoal: "Child tolerates progressively greater water exposure.",
            achievementCriteria: [
              "Child remains calm during exposure.",
              "Child adapts to water on the face.",
            ],
          },
        ],
      },
      {
        skillKey: "breath_control",
        order: 2,
        name: "Breath Control",
        description:
          "Develop controlled breath holding during brief immersion.",
        achievementStandard: [
          "Child tolerates brief immersion.",
          "Child progresses toward approximately three seconds of breath holding.",
          "Child does not repeatedly cough after exposure.",
        ],
        coachingCues: [
          "Use predictable preparation.",
          "Begin with approximately one second.",
          "Progress toward approximately three seconds.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "brief_immersion",
            order: 1,
            name: "Brief Immersion",
            instructions:
              "Introduce approximately one second of immersion and gradually progress toward approximately three seconds as the child adapts.",
            equipment: [],
            coachingCues: [
              "Keep immersion brief.",
              "Watch for calm adaptation.",
              "Do not progress solely because of age or class count.",
            ],
            progressionGoal: "Child demonstrates appropriate developmental breath control.",
            achievementCriteria: [
              "Child tolerates brief immersion.",
              "Child remains calm.",
              "Child progresses toward approximately three seconds.",
            ],
          },
        ],
      },
      {
        skillKey: "reach_safe_point",
        order: 3,
        name: "Movement Toward Safe Point",
        description:
          "Teach the child to move toward the ladder or another safe point while controlling the breath.",
        achievementStandard: [
          "Child can move toward a safe point from approximately two metres.",
          "Child can reach or grab a safe point.",
        ],
        coachingCues: [
          "Keep the destination clear.",
          "Use appropriate support.",
          "Progress distance according to ability.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "move_to_ladder",
            order: 1,
            name: "Move Toward Ladder",
            instructions:
              "From approximately two metres, guide the child toward the ladder while maintaining breath control.",
            equipment: [],
            coachingCues: [
              "Keep the ladder visible.",
              "Support as needed.",
              "Prioritize safety.",
            ],
            progressionGoal: "Child reaches a safe point independently when ready.",
            achievementCriteria: [
              "Child moves toward the safe point.",
              "Child can reach or grab the ladder.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "propulsion",
    order: 3,
    name: "Propulsion",
    objective:
      "Develop floating, kicking, pulling, balance and body position while progressively reducing equipment support.",
    achievementCriteria: [
      "Child moves from supported equipment toward independent propulsion.",
      "Child develops appropriate horizontal body position.",
      "Child demonstrates kicking and pulling.",
      "Child can move forward with progressively less support.",
    ],
    skills: [
      {
        skillKey: "supported_propulsion",
        order: 1,
        name: "Supported Propulsion",
        description:
          "Use equipment to develop kicking, pulling, floating and body position.",
        achievementStandard: [
          "Child can move with equipment support.",
          "Child demonstrates kicking and pulling.",
          "Child maintains appropriate body position with support.",
        ],
        coachingCues: [
          "Challenge without overwhelming the child.",
          "Use equipment to create confidence and movement.",
          "Progress support gradually.",
        ],
        equipment: [
          equipment.smallNoodle,
          equipment.largeNoodle,
        ],
        drills: [
          {
            drillKey: "double_noodle_propulsion",
            order: 1,
            name: "Double-Noodle Propulsion",
            instructions:
              "Place a small noodle around the waist and a large noodle under the arms. Develop kicking and pulling while the coach demonstrates the pulling action.",
            equipment: [
              equipment.smallNoodle,
              equipment.largeNoodle,
            ],
            coachingCues: [
              "Maintain comfortable body position.",
              "Encourage active kicking.",
              "Encourage active pulling.",
            ],
            progressionGoal: "Child begins moving independently with flotation support.",
            achievementCriteria: [
              "Child kicks and pulls with support.",
              "Child moves forward with equipment.",
            ],
          },
        ],
      },
      {
        skillKey: "reduced_equipment_propulsion",
        order: 2,
        name: "Reduced-Equipment Propulsion",
        description:
          "Progressively remove flotation support while maintaining propulsion.",
        achievementStandard: [
          "Child uses less equipment while continuing to move.",
          "Child maintains body position as support is reduced.",
        ],
        coachingCues: [
          "Remove one support at a time.",
          "Keep the child moving.",
          "Return support when needed.",
        ],
        equipment: [
          equipment.smallNoodle,
          equipment.largeNoodle,
        ],
        drills: [
          {
            drillKey: "progressive_equipment_removal",
            order: 1,
            name: "Progressive Equipment Removal",
            instructions:
              "Remove the small noodle and place the large noodle around the waist. Later remove the large noodle and replace it with the small noodle to further reduce support.",
            equipment: [
              equipment.smallNoodle,
              equipment.largeNoodle,
            ],
            coachingCues: [
              "Remove support gradually.",
              "Watch body position.",
              "Increase support again if needed.",
            ],
            progressionGoal: "Child develops independent propulsion with minimal flotation support.",
            achievementCriteria: [
              "Child moves with reduced equipment.",
              "Child maintains useful body position.",
            ],
          },
        ],
      },
      {
        skillKey: "head_down_kicking_pulling",
        order: 3,
        name: "Head-Down Kicking and Pulling",
        description:
          "Develop forward movement while the head is down.",
        achievementStandard: [
          "Child can kick and pull with the head down.",
          "Child can travel an appropriate distance, approximately five metres when ready.",
        ],
        coachingCues: [
          "Keep the movement playful but purposeful.",
          "Maintain horizontal position.",
          "Adjust distance to ability.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "five_meter_head_down_propulsion",
            order: 1,
            name: "Head-Down Propulsion",
            instructions:
              "Practise head-down kicking and pulling for approximately five metres, adjusted to the child's ability.",
            equipment: [],
            coachingCues: [
              "Maintain forward movement.",
              "Keep the head down.",
              "Adjust distance to confidence.",
            ],
            progressionGoal: "Child demonstrates independent forward propulsion.",
            achievementCriteria: [
              "Child moves forward with kicking and pulling.",
              "Child maintains useful body position.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "doggy_paddle_breathing",
    order: 4,
    name: "Doggy Paddle & Breathing",
    objective:
      "Develop functional independent swimming through Swimingly's doggy-paddle standard and breathing.",
    achievementCriteria: [
      "Arms stretch forward and pull inside the water.",
      "Legs remain behind the body.",
      "Body remains horizontal.",
      "Head remains down during bubbles.",
      "Chin touches the water when coming up for air.",
      "Breathing is synchronized with swimming.",
    ],
    skills: [
      {
        skillKey: "independent_doggy_paddle",
        order: 1,
        name: "Independent Doggy Paddle",
        description:
          "Develop the child's first independent propulsion pattern.",
        achievementStandard: [
          "Arms stretch forward and pull inside the water.",
          "Legs remain behind the body.",
          "Body remains horizontal.",
          "Child propels independently.",
        ],
        coachingCues: [
          "Keep arms inside the water.",
          "Keep legs behind the body.",
          "Maintain horizontal position.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "independent_doggy_paddle",
            order: 1,
            name: "Independent Doggy Paddle",
            instructions:
              "Encourage the child to independently propel using forward-reaching arms, underwater pulling and horizontal body position.",
            equipment: [],
            coachingCues: [
              "Arms stay in the water.",
              "Keep the body horizontal.",
              "Legs remain behind.",
            ],
            progressionGoal: "Child performs independent doggy paddle.",
            achievementCriteria: [
              "Child propels independently.",
              "Body remains reasonably horizontal.",
              "Arms remain inside the water.",
            ],
          },
        ],
      },
      {
        skillKey: "doggy_paddle_breathing",
        order: 2,
        name: "Doggy Paddle With Breathing",
        description:
          "Coordinate breathing with doggy-paddle propulsion.",
        achievementStandard: [
          "Head remains down while blowing bubbles.",
          "Chin touches the water when coming up for air.",
          "Child returns to the water and continues propulsion.",
        ],
        coachingCues: [
          "Keep the chin close to the water.",
          "Synchronize breathing with propulsion.",
          "Return to swimming after breathing.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "doggy_paddle_breathe",
            order: 1,
            name: "Doggy Paddle → Breathe → Continue",
            instructions:
              "Child moves forward, comes up for air, breathes with the chin touching the water, returns to the water and continues propulsion.",
            equipment: [],
            coachingCues: [
              "Do not allow breathing to stop propulsion unnecessarily.",
              "Keep chin close to water.",
              "Return to the water after breathing.",
            ],
            progressionGoal: "Child independently coordinates propulsion and breathing.",
            achievementCriteria: [
              "Child comes up for air.",
              "Child returns to the water.",
              "Child continues propulsion.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "back_float_rotation",
    order: 5,
    name: "Back Float & Rotation",
    objective:
      "Develop back recovery, breathing position and front-to-back transitions.",
    achievementCriteria: [
      "Child can float on the back with appropriate support reduction.",
      "Child can roll from doggy paddle onto the back.",
      "Child can breathe while on the back.",
      "Child can return from the back to doggy paddle.",
    ],
    skills: [
      {
        skillKey: "back_float",
        order: 1,
        name: "Back Float",
        description:
          "Develop relaxation, ears-in-water position and hips-up body position.",
        achievementStandard: [
          "Child accepts the back position.",
          "Ears are in the water.",
          "Child develops relaxation.",
          "Child develops hips-up position.",
        ],
        coachingCues: [
          "Encourage relaxation.",
          "Keep ears in the water.",
          "Develop hips-up position.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "supported_back_float",
            order: 1,
            name: "Supported Back Float",
            instructions:
              "Introduce the back position with ears in the water, develop relaxation and gradually work toward a hips-up position.",
            equipment: [],
            coachingCues: [
              "Keep the child calm.",
              "Support progressively less.",
              "Encourage relaxation rather than forcing position.",
            ],
            progressionGoal: "Child can maintain a useful back position.",
            achievementCriteria: [
              "Child accepts the back position.",
              "Child can remain sufficiently relaxed.",
            ],
          },
        ],
      },
      {
        skillKey: "front_back_rotation",
        order: 2,
        name: "Front-to-Back and Back-to-Front Rotation",
        description:
          "Develop recovery by rolling between doggy paddle and back position.",
        achievementStandard: [
          "Child can roll from doggy paddle onto the back.",
          "Child can continue breathing on the back.",
          "Child can return from the back to doggy paddle.",
        ],
        coachingCues: [
          "Keep movements controlled.",
          "Maintain breathing opportunity.",
          "Reconnect to propulsion after the roll.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "doggy_back_doggy",
            order: 1,
            name: "Doggy Paddle → Back → Doggy Paddle",
            instructions:
              "From doggy paddle, guide the child to roll onto the back, breathe, then roll back into doggy paddle and continue swimming.",
            equipment: [],
            coachingCues: [
              "Use the back as a recovery position.",
              "Maintain calm breathing.",
              "Return to propulsion after recovery.",
            ],
            progressionGoal: "Child independently uses back recovery and returns to propulsion.",
            achievementCriteria: [
              "Child rolls onto the back.",
              "Child breathes on the back.",
              "Child returns to doggy paddle.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "integrated_water_safety",
    order: 6,
    name: "Integrated Water Safety",
    objective:
      "Combine swimming, breathing, recovery and emergency return-to-safety skills.",
    achievementCriteria: [
      "Child can jump into deeper water under controlled instruction when ready.",
      "Child can swim toward the coach.",
      "Child can progress toward swimming back to the pool edge.",
      "Child can reach and exit the pool.",
      "Child follows supervised water-entry rules.",
    ],
    skills: [
      {
        skillKey: "controlled_jump_and_swim",
        order: 1,
        name: "Controlled Jump and Swim",
        description:
          "Develop the ability to enter deeper water under controlled instruction and swim toward safety.",
        achievementStandard: [
          "Child can perform a controlled jump when developmentally ready.",
          "Child swims toward the coach.",
          "Child progresses toward swimming to the pool edge.",
        ],
        coachingCues: [
          "Coach remains in the water.",
          "Use controlled instruction.",
          "Do not allow unrestricted jumping.",
          "Only progress when appropriate.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "jump_to_coach",
            order: 1,
            name: "Controlled Jump to Coach",
            instructions:
              "With the coach inside the water, child jumps into deeper water under controlled instruction and swims toward the coach.",
            equipment: [],
            coachingCues: [
              "Coach remains in the water.",
              "Keep the jump supervised.",
              "Support the child immediately if needed.",
            ],
            progressionGoal: "Child becomes capable of controlled entry and movement toward safety.",
            achievementCriteria: [
              "Child enters under instruction.",
              "Child swims toward the coach.",
            ],
          },
        ],
      },
      {
        skillKey: "return_to_pool_edge",
        order: 2,
        name: "Return to Pool Edge",
        description:
          "Develop emergency return-to-safety swimming and pool exit.",
        achievementStandard: [
          "Child can swim toward the pool edge.",
          "Child can reach the edge.",
          "Child can exit the pool using an appropriate exit method.",
        ],
        coachingCues: [
          "Keep the edge as the destination.",
          "Use appropriate support.",
          "Prioritize safe exit.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "swim_back_to_edge",
            order: 1,
            name: "Swim Back to Safety",
            instructions:
              "Child swims toward the pool edge, reaches it and exits using an appropriate exit method.",
            equipment: [],
            coachingCues: [
              "Keep the child moving toward safety.",
              "Coach remains close.",
              "Reinforce the exit sequence.",
            ],
            progressionGoal: "Child can return to and exit the pool in an emergency.",
            achievementCriteria: [
              "Child reaches the edge.",
              "Child exits appropriately.",
            ],
          },
        ],
      },
    ],
  },
];

const freestyleLevels = [
  {
    levelKey: "water_independence_glide",
    order: 1,
    name: "Water Independence & Glide",
    objective:
      "Develop horizontal position, head-down glide, wall push and safe shallow-water stopping.",
    achievementCriteria: [
      "Learner can enter the horizontal position with support.",
      "Learner can glide with head down.",
      "Learner can push from the wall with appropriate setup.",
      "Learner can stop safely before raising the head.",
    ],
    skills: [
      {
        skillKey: "horizontal_position",
        order: 1,
        name: "Horizontal Position",
        description: "Develop a comfortable horizontal swimming position.",
        achievementStandard: [
          "Learner maintains a supported horizontal position.",
          "Learner progressively requires less support.",
        ],
        coachingCues: [
          "Use equipment to create confidence.",
          "Maintain a useful horizontal body position.",
        ],
        equipment: [equipment.twoNoodles, equipment.poolBuoy, equipment.board],
        drills: [
          {
            drillKey: "supported_horizontal_position",
            order: 1,
            name: "Supported Horizontal Position",
            instructions:
              "Use two noodles under the arms, a pool buoy under the legs and a board in front with the head up. Remove the board as confidence improves.",
            equipment: [
              equipment.twoNoodles,
              equipment.poolBuoy,
              equipment.board,
            ],
            coachingCues: [
              "Keep the body horizontal.",
              "Use support to build confidence.",
              "Reduce support progressively.",
            ],
            progressionGoal: "Learner maintains horizontal position with less equipment.",
            achievementCriteria: [
              "Learner can hold horizontal position.",
              "Learner remains comfortable in the position.",
            ],
          },
        ],
      },
      {
        skillKey: "head_down_glide",
        order: 2,
        name: "Head-Down Glide",
        description: "Develop a controlled head-down glide.",
        achievementStandard: [
          "Learner places the head down.",
          "Learner maintains a controlled glide.",
        ],
        coachingCues: [
          "Head down before pushing.",
          "Maintain a long body position.",
        ],
        equipment: [equipment.twoNoodles, equipment.poolBuoy],
        drills: [
          {
            drillKey: "head_down_glide",
            order: 1,
            name: "Head-Down Glide",
            instructions:
              "Use two noodles and a pool buoy, then progressively remove support while maintaining the head-down glide.",
            equipment: [equipment.twoNoodles, equipment.poolBuoy],
            coachingCues: [
              "Put the head down before pushing.",
              "Stay long through the body.",
            ],
            progressionGoal: "Learner glides with reduced support.",
            achievementCriteria: [
              "Head remains down during the glide.",
              "Learner maintains useful body position.",
            ],
          },
        ],
      },
      {
        skillKey: "wall_push",
        order: 3,
        name: "Wall Push",
        description: "Develop an appropriate push from the wall into a glide.",
        achievementStandard: [
          "Learner sets up correctly.",
          "Learner pushes from the wall while maintaining the intended position.",
        ],
        coachingCues: [
          "Head down before pushing.",
          "Maintain the body line after the push.",
        ],
        equipment: [equipment.poolBuoy],
        drills: [
          {
            drillKey: "wall_push_glide",
            order: 1,
            name: "Wall Push With Buoy",
            instructions:
              "Place the pool buoy at the thighs and practise pushing from the wall into a controlled glide.",
            equipment: [equipment.poolBuoy],
            coachingCues: [
              "Head down before pushing.",
              "Push into a long body position.",
            ],
            progressionGoal: "Learner can initiate a controlled glide from the wall.",
            achievementCriteria: [
              "Learner sets up correctly.",
              "Learner pushes safely.",
            ],
          },
        ],
      },
      {
        skillKey: "safe_shallow_water_stop",
        order: 4,
        name: "Safe Shallow-Water Stop",
        description: "Develop the Swimingly safe stop sequence.",
        achievementStandard: [
          "Learner bends knees toward the chest.",
          "Learner pulls hands from front to back.",
          "Feet touch the floor before the head is raised.",
        ],
        coachingCues: [
          "Keep the head down.",
          "Bend the knees toward the chest.",
          "Ensure feet touch the floor before raising the head.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "glide_stop",
            order: 1,
            name: "Glide and Stop",
            instructions:
              "Practise a glide followed by the safe shallow-water stop: bend knees toward the chest, pull hands from front to back, ensure feet touch the floor, then raise the head.",
            equipment: [],
            coachingCues: [
              "Keep head down.",
              "Feet first, then raise the head.",
            ],
            progressionGoal: "Learner can safely stop after gliding.",
            achievementCriteria: [
              "Learner completes the stop sequence safely.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "flutter_kick",
    order: 2,
    name: "Flutter Kick",
    objective: "Develop controlled flutter kick while maintaining body position.",
    achievementCriteria: [
      "Learner produces a recognizable flutter kick.",
      "Learner bends at the knees to create the kicking action.",
      "Learner maintains the intended body position.",
    ],
    skills: [
      {
        skillKey: "flutter_kick",
        order: 1,
        name: "Controlled Flutter Kick",
        description: "Develop controlled flutter kick with progressively less support.",
        achievementStandard: [
          "Knees bend appropriately during the kicking action.",
          "Legs produce recognizable propulsion.",
          "Body position remains controlled.",
        ],
        coachingCues: [
          "Kick from a controlled body position.",
          "Avoid simply lifting the legs upward.",
          "Use the buoy for support, then reduce it.",
        ],
        equipment: [equipment.poolBuoy],
        drills: [
          {
            drillKey: "flutter_kick_with_buoy",
            order: 1,
            name: "Flutter Kick With Buoy",
            instructions:
              "Push from the wall and kick with a pool buoy, then briefly remove the buoy when appropriate.",
            equipment: [equipment.poolBuoy],
            coachingCues: [
              "Maintain horizontal position.",
              "Use the knees appropriately.",
              "Progress toward no buoy.",
            ],
            progressionGoal: "Learner produces a controlled flutter kick without relying on the buoy.",
            achievementCriteria: [
              "Flutter kick is recognizable.",
              "Body position is maintained.",
              "Support can be reduced.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "freestyle_pull_rotation",
    order: 3,
    name: "Freestyle Pull & Rotation",
    objective:
      "Develop pull mechanics, palm-back finish, body rotation and alternating pulls.",
    achievementCriteria: [
      "Learner understands the pull path.",
      "Learner finishes with the palm facing backward.",
      "Learner rotates the body with the arm action.",
      "Learner can alternate pulls.",
    ],
    skills: [
      {
        skillKey: "freestyle_pull",
        order: 1,
        name: "Freestyle Pull",
        description: "Develop the freestyle pull pathway.",
        achievementStandard: [
          "Learner performs a controlled pull.",
          "Palm finishes facing backward.",
          "Learner can perform one-arm and alternating pulls.",
        ],
        coachingCues: [
          "Finish with palm facing backward.",
          "Allow body rotation.",
          "Keep the pull firm but controlled.",
        ],
        equipment: [equipment.poolBuoy, equipment.board],
        drills: [
          {
            drillKey: "standing_pull",
            order: 1,
            name: "Standing Pull",
            instructions:
              "Practise the freestyle pull while standing. Finish with the palm facing backward and allow body rotation.",
            equipment: [],
            coachingCues: [
              "Finish palm backward.",
              "Allow rotation.",
            ],
            progressionGoal: "Learner understands the pull path before adding full swimming.",
            achievementCriteria: [
              "Pull path is recognizable.",
              "Palm finishes backward.",
            ],
          },
          {
            drillKey: "one_arm_pull",
            order: 2,
            name: "One-Arm Pull",
            instructions:
              "Use a pool buoy at the thighs and a board held horizontally in front. The trained hand returns under the board after each pull.",
            equipment: [equipment.poolBuoy, equipment.board],
            coachingCues: [
              "Maintain body position.",
              "Return the trained hand under the board.",
              "Allow body rotation.",
            ],
            progressionGoal: "Learner performs one-arm pull with controlled rotation.",
            achievementCriteria: [
              "Learner performs the pull.",
              "Learner maintains rotation.",
            ],
          },
          {
            drillKey: "alternate_pulls",
            order: 3,
            name: "Alternate Pulls",
            instructions:
              "Alternate the pull between the arms while maintaining body position and rotation.",
            equipment: [equipment.poolBuoy, equipment.board],
            coachingCues: [
              "Alternate smoothly.",
              "Maintain body rotation.",
            ],
            progressionGoal: "Learner connects the pull pattern between both arms.",
            achievementCriteria: [
              "Both arms participate.",
              "Rotation remains connected.",
            ],
          },
        ],
      },
      {
        skillKey: "body_rotation",
        order: 2,
        name: "Body Rotation",
        description: "Use body rotation rather than relying only on the arm.",
        achievementStandard: [
          "Body rotates with the pull.",
          "Learner avoids relying only on shoulder or arm movement.",
        ],
        coachingCues: [
          "Allow the body to rotate.",
          "Use the pull to connect the body movement.",
        ],
        equipment: [equipment.poolBuoy, equipment.board],
        drills: [
          {
            drillKey: "pull_with_rotation",
            order: 1,
            name: "Pull With Body Rotation",
            instructions:
              "Perform one-arm and alternating pulls while deliberately allowing the body to rotate with the arm action.",
            equipment: [equipment.poolBuoy, equipment.board],
            coachingCues: [
              "Rotate with the pull.",
              "Avoid isolated arm movement.",
            ],
            progressionGoal: "Learner connects arm action to body rotation.",
            achievementCriteria: [
              "Body rotation is visible.",
              "Pull and rotation work together.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "recovery_coordination",
    order: 4,
    name: "Recovery & Coordination",
    objective:
      "Develop recovery, rotation and coordination between kick and pull.",
    achievementCriteria: [
      "Shoulders and recovery show the intended movement.",
      "Kick remains connected to body position.",
      "Learner can connect kick and pull.",
    ],
    skills: [
      {
        skillKey: "recovery",
        order: 1,
        name: "Recovery",
        description: "Develop freestyle arm recovery.",
        achievementStandard: [
          "Shoulders come out appropriately during recovery.",
          "Recovery remains connected to body rotation.",
        ],
        coachingCues: [
          "Allow the shoulder to come out appropriately.",
          "Connect recovery to rotation.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "zipper_drill",
            order: 1,
            name: "Zipper Drill",
            instructions:
              "Use the zipper drill to develop rotation and better freestyle recovery.",
            equipment: [],
            coachingCues: [
              "Connect shoulder movement to rotation.",
              "Keep the recovery controlled.",
            ],
            progressionGoal: "Learner develops a more connected recovery.",
            achievementCriteria: [
              "Recovery movement is recognizable.",
              "Rotation supports the recovery.",
            ],
          },
        ],
      },
      {
        skillKey: "kick_pull_coordination",
        order: 2,
        name: "Kick + Pull Coordination",
        description: "Connect kicking with one-arm and alternating pulls.",
        achievementStandard: [
          "Kick remains visible.",
          "Kick remains connected to body position.",
          "Learner can combine kick and pull.",
        ],
        coachingCues: [
          "Keep the kick visible.",
          "Maintain body position.",
          "Connect kick to the pull.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "kick_one_arm_pull",
            order: 1,
            name: "Kick + One-Arm Pull",
            instructions:
              "Combine flutter kick with one-arm pull while maintaining body position.",
            equipment: [],
            coachingCues: [
              "Keep kicking.",
              "Connect kick and pull.",
            ],
            progressionGoal: "Learner combines propulsion components.",
            achievementCriteria: [
              "Kick remains active.",
              "Pull remains controlled.",
            ],
          },
          {
            drillKey: "kick_alternate_pull",
            order: 2,
            name: "Kick + Alternate Pull",
            instructions:
              "Combine flutter kick with alternating pulls.",
            equipment: [],
            coachingCues: [
              "Keep the kick connected.",
              "Alternate the arms smoothly.",
            ],
            progressionGoal: "Learner connects kick with alternating pulls.",
            achievementCriteria: [
              "Kick and pull work together.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "side_breathing",
    order: 5,
    name: "Side Breathing",
    objective:
      "Develop hip-led side breathing without lifting the head.",
    achievementCriteria: [
      "Learner turns to breathe without lifting the head.",
      "Movement begins from the hips.",
      "Learner returns to the head-down position.",
    ],
    skills: [
      {
        skillKey: "side_breathing",
        order: 1,
        name: "Side Breathing",
        description:
          "Develop controlled side breathing through hip-led rotation.",
        achievementStandard: [
          "Learner rolls to the side to breathe.",
          "Learner keeps the head low.",
          "Learner returns to the head-down position.",
        ],
        coachingCues: [
          "Movement starts from the hips.",
          "Keep the head as low as possible.",
          "Do not lift the head to breathe.",
        ],
        equipment: [
          equipment.poolBuoy,
          equipment.board,
          equipment.goggleCase,
        ],
        drills: [
          {
            drillKey: "bubble_roll_breathe",
            order: 1,
            name: "Bubble → Roll → Breathe",
            instructions:
              "Practise head-down bubbles, roll to the side and breathe. Progress from supported positions toward independent movement.",
            equipment: [equipment.poolBuoy, equipment.board],
            coachingCues: [
              "Roll from the hips.",
              "Keep the head low.",
              "Do not lift the head.",
            ],
            progressionGoal: "Learner can breathe to the side while maintaining body position.",
            achievementCriteria: [
              "Learner rolls to breathe.",
              "Head remains low.",
              "Learner returns to head-down position.",
            ],
          },
          {
            drillKey: "one_arm_pull_breathing",
            order: 2,
            name: "One-Arm Pull With Breathing",
            instructions:
              "Use one hand on the board and begin the head roll as the pull starts. Progress through pool buoy, goggle case and no-equipment versions.",
            equipment: [equipment.board, equipment.poolBuoy, equipment.goggleCase],
            coachingCues: [
              "Begin the roll as the pull starts.",
              "Pull slowly enough to breathe.",
              "Keep the head low.",
            ],
            progressionGoal: "Learner coordinates pull and breathing with reduced support.",
            achievementCriteria: [
              "Breathing occurs during the pull.",
              "Head does not lift.",
              "Support can be reduced.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "integrated_freestyle",
    order: 6,
    name: "Integrated Freestyle",
    objective:
      "Combine kick, pull, breathing and rotation into continuous freestyle with reduced or no equipment.",
    achievementCriteria: [
      "Learner combines kick, pull and breathing.",
      "Learner uses progressively less equipment.",
      "Learner can breathe every fourth pull when introduced.",
      "Learner can swim continuously and safely.",
    ],
    skills: [
      {
        skillKey: "integrated_freestyle",
        order: 1,
        name: "Integrated Freestyle",
        description:
          "Combine the major freestyle components into continuous swimming.",
        achievementStandard: [
          "Kick, pull, rotation and breathing are connected.",
          "Equipment is reduced or removed.",
          "Learner can swim continuously with appropriate safety.",
        ],
        coachingCues: [
          "Keep the components connected.",
          "Correct the weakest component without abandoning full-stroke practice.",
          "Use isolated drills briefly when needed.",
        ],
        equipment: [equipment.goggleCase],
        drills: [
          {
            drillKey: "continuous_freestyle",
            order: 1,
            name: "Continuous Freestyle",
            instructions:
              "Combine kick, pull, rotation and breathing in continuous freestyle. Use reduced or no equipment as appropriate.",
            equipment: [equipment.goggleCase],
            coachingCues: [
              "Maintain continuity.",
              "Correct the weakest component.",
              "Reconnect isolated corrections to full swimming.",
            ],
            progressionGoal: "Learner swims continuous freestyle safely.",
            achievementCriteria: [
              "Learner combines the major components.",
              "Learner swims continuously.",
            ],
          },
          {
            drillKey: "breathing_every_fourth_pull",
            order: 2,
            name: "Breathing Every Fourth Pull",
            instructions:
              "Introduce breathing every fourth pull when the learner is ready.",
            equipment: [],
            coachingCues: [
              "Maintain body position.",
              "Do not lift the head.",
              "Keep the rhythm controlled.",
            ],
            progressionGoal: "Learner integrates breathing rhythm into continuous freestyle.",
            achievementCriteria: [
              "Learner maintains breathing rhythm.",
              "Stroke remains controlled.",
            ],
          },
        ],
      },
    ],
  },
];

const breaststrokeLevels = [
  {
    levelKey: "water_independence",
    order: 1,
    name: "Water Independence",
    objective:
      "Develop horizontal position, glide, wall push and safe stopping.",
    achievementCriteria: [
      "Learner can glide and stop with progressively less support.",
      "Learner can push from the wall safely.",
    ],
    skills: [
      {
        skillKey: "horizontal_position",
        order: 1,
        name: "Horizontal Position",
        description: "Develop comfortable horizontal water position.",
        achievementStandard: [
          "Learner can maintain horizontal position with support.",
          "Support can be reduced progressively.",
        ],
        coachingCues: [
          "Build confidence with support.",
          "Maintain a useful body position.",
        ],
        equipment: [equipment.twoNoodles, equipment.poolBuoy, equipment.board],
        drills: [
          {
            drillKey: "supported_horizontal_position",
            order: 1,
            name: "Supported Horizontal Position",
            instructions:
              "Use two noodles, pool buoy and board to establish horizontal position before progressively removing support.",
            equipment: [
              equipment.twoNoodles,
              equipment.poolBuoy,
              equipment.board,
            ],
            coachingCues: [
              "Keep the body horizontal.",
              "Reduce support progressively.",
            ],
            progressionGoal: "Learner becomes comfortable in horizontal position.",
            achievementCriteria: [
              "Learner maintains horizontal position.",
            ],
          },
        ],
      },
      {
        skillKey: "head_down_glide",
        order: 2,
        name: "Head-Down Glide",
        description: "Develop controlled glide with head down.",
        achievementStandard: [
          "Learner glides with head down.",
          "Learner maintains appropriate body position.",
        ],
        coachingCues: [
          "Head down before pushing.",
          "Maintain a long body line.",
        ],
        equipment: [equipment.twoNoodles, equipment.poolBuoy],
        drills: [
          {
            drillKey: "head_down_glide",
            order: 1,
            name: "Head-Down Glide",
            instructions:
              "Practise supported head-down gliding and progressively reduce flotation support.",
            equipment: [equipment.twoNoodles, equipment.poolBuoy],
            coachingCues: [
              "Keep the head down.",
              "Maintain body position.",
            ],
            progressionGoal: "Learner glides with reduced support.",
            achievementCriteria: [
              "Learner can glide with head down.",
            ],
          },
        ],
      },
      {
        skillKey: "safe_stop",
        order: 3,
        name: "Safe Stop",
        description: "Develop a safe shallow-water stop.",
        achievementStandard: [
          "Learner bends the knees.",
          "Learner pulls hands back.",
          "Feet touch the floor before raising the head.",
        ],
        coachingCues: [
          "Keep the head down.",
          "Feet first, then raise the head.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "glide_stop",
            order: 1,
            name: "Glide and Stop",
            instructions:
              "Practise glide followed by the safe stopping sequence.",
            equipment: [],
            coachingCues: [
              "Stay controlled.",
              "Feet touch before raising the head.",
            ],
            progressionGoal: "Learner stops safely after gliding.",
            achievementCriteria: [
              "Learner completes the stop sequence.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "breaststroke_pull",
    order: 2,
    name: "Breaststroke Pull",
    objective:
      "Develop hands-together pull mechanics and controlled head-up breathing.",
    achievementCriteria: [
      "Learner keeps hands together in front.",
      "Learner performs a controlled pull.",
      "Hands return to the front.",
      "Learner can coordinate head-up breathing.",
    ],
    skills: [
      {
        skillKey: "breaststroke_pull",
        order: 1,
        name: "Breaststroke Pull",
        description:
          "Develop the breaststroke pull with progressively less support.",
        achievementStandard: [
          "Hands remain in the intended front position.",
          "Pull is slow but firm.",
          "Hands return together before stretching forward.",
        ],
        coachingCues: [
          "Keep hands together in front.",
          "Pull slowly but firmly.",
          "Return hands to the front.",
        ],
        equipment: [equipment.twoNoodles, equipment.oneNoodle, equipment.poolBuoy],
        drills: [
          {
            drillKey: "supported_breaststroke_pull",
            order: 1,
            name: "Supported Breaststroke Pull",
            instructions:
              "Use two noodles and a pool buoy with hands together in front. Coach may support the hands.",
            equipment: [equipment.twoNoodles, equipment.poolBuoy],
            coachingCues: [
              "Keep hands together.",
              "Stay controlled.",
              "Coach supports when necessary.",
            ],
            progressionGoal: "Learner understands breaststroke pull shape.",
            achievementCriteria: [
              "Learner performs the pull.",
              "Hands return to front.",
            ],
          },
          {
            drillKey: "reduced_support_breaststroke_pull",
            order: 2,
            name: "Reduced-Support Breaststroke Pull",
            instructions:
              "Repeat the breaststroke pull with one noodle and then with pool buoy only.",
            equipment: [equipment.oneNoodle, equipment.poolBuoy],
            coachingCues: [
              "Maintain hands together.",
              "Pull slowly but firmly.",
              "Reduce support progressively.",
            ],
            progressionGoal: "Learner performs pull with reduced support.",
            achievementCriteria: [
              "Pull remains controlled.",
              "Hands return to front.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "breaststroke_kick",
    order: 3,
    name: "Breaststroke Kick",
    objective:
      "Develop dorsiflexed feet, heel recovery, outward push and closure.",
    achievementCriteria: [
      "Feet remain dorsiflexed.",
      "Heels recover toward the butt.",
      "Water is pushed backward.",
      "Legs close.",
      "Kick finishes with legs straight and toes together.",
    ],
    skills: [
      {
        skillKey: "breaststroke_kick",
        order: 1,
        name: "Breaststroke Kick",
        description:
          "Develop the complete breaststroke kick progression.",
        achievementStandard: [
          "Feet remain dorsiflexed.",
          "Heels approach the butt.",
          "Feet push water backward.",
          "Legs close.",
          "Legs finish straight with toes together.",
        ],
        coachingCues: [
          "Keep feet dorsiflexed.",
          "Heels approach the butt.",
          "Keep knees relatively closer than excessively apart.",
          "Push water backward.",
          "Finish with straight legs and toes together.",
        ],
        equipment: [
          equipment.twoNoodles,
          equipment.board,
          equipment.oneNoodle,
        ],
        drills: [
          {
            drillKey: "supported_breaststroke_kick",
            order: 1,
            name: "Supported Breaststroke Kick",
            instructions:
              "Use two noodles around the waist and hold a board in front. Practise dorsiflexion, heel recovery, outward push and closure.",
            equipment: [equipment.twoNoodles, equipment.board],
            coachingCues: [
              "Feet face away from each other.",
              "Heels approach the butt.",
              "Push water backward.",
              "Close the legs.",
            ],
            progressionGoal: "Learner understands the complete kick sequence.",
            achievementCriteria: [
              "Feet are dorsiflexed.",
              "Heels recover.",
              "Legs close.",
            ],
          },
          {
            drillKey: "reduced_support_breaststroke_kick",
            order: 2,
            name: "Reduced-Support Breaststroke Kick",
            instructions:
              "Remove one noodle, then the second noodle and eventually the board when the learner is ready.",
            equipment: [equipment.oneNoodle, equipment.board],
            coachingCues: [
              "Maintain kick mechanics as support is removed.",
              "Finish with straight legs and toes together.",
            ],
            progressionGoal: "Learner performs kick independently.",
            achievementCriteria: [
              "Kick remains recognizable with reduced support.",
              "Legs finish straight.",
              "Toes come together.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "pull_kick_coordination",
    order: 4,
    name: "Pull + Kick Coordination",
    objective:
      "Connect the breaststroke pull and kick into a recognizable stroke rhythm.",
    achievementCriteria: [
      "Learner can perform two kicks followed by one pull to breathe.",
      "Learner can reduce equipment support.",
      "Learner can perform one strong kick followed by bubbles and breathing.",
    ],
    skills: [
      {
        skillKey: "pull_kick_coordination",
        order: 1,
        name: "Pull + Kick Coordination",
        description:
          "Combine breaststroke kick and pull with progressively less support.",
        achievementStandard: [
          "Learner connects kick and pull.",
          "Learner can use two kicks followed by one pull to breathe.",
          "Learner progresses toward one strong kick and breathing.",
        ],
        coachingCues: [
          "Keep the rhythm clear.",
          "Reduce support progressively.",
          "Use the kick to establish propulsion.",
        ],
        equipment: [equipment.twoNoodles, equipment.oneNoodle],
        drills: [
          {
            drillKey: "two_kicks_one_pull",
            order: 1,
            name: "Two Kicks → One Pull",
            instructions:
              "Use two noodles initially and practise two kicks followed by one pull to breathe. Remove one noodle and eventually all noodles.",
            equipment: [equipment.twoNoodles, equipment.oneNoodle],
            coachingCues: [
              "Maintain rhythm.",
              "Complete the kick before the pull.",
              "Reduce support progressively.",
            ],
            progressionGoal: "Learner connects the major breaststroke components.",
            achievementCriteria: [
              "Two kicks and one pull can be coordinated.",
              "Equipment can be reduced.",
            ],
          },
          {
            drillKey: "one_strong_kick_breathe",
            order: 2,
            name: "One Strong Kick → Bubbles → Breathe",
            instructions:
              "Practise one strong kick, bubbles and coming out to breathe.",
            equipment: [],
            coachingCues: [
              "Make the kick strong and controlled.",
              "Blow bubbles before breathing.",
              "Maintain rhythm.",
            ],
            progressionGoal: "Learner develops a more recognizable continuous rhythm.",
            achievementCriteria: [
              "Learner performs a strong kick.",
              "Learner coordinates bubbles and breathing.",
            ],
          },
        ],
      },
    ],
  },

  {
    levelKey: "deep_side_readiness",
    order: 5,
    name: "Deep-Side Readiness",
    objective:
      "Assess coordinated stroke and controlled breathing for progression into deeper water.",
    achievementCriteria: [
      "Learner demonstrates coordinated breaststroke.",
      "Learner demonstrates controlled breathing.",
      "Coach determines readiness based on control and safety.",
    ],
    skills: [
      {
        skillKey: "coordinated_breaststroke",
        order: 1,
        name: "Coordinated Breaststroke",
        description:
          "Combine pull, kick, breathing and timing into meaningful breaststroke.",
        achievementStandard: [
          "Pull and kick are connected.",
          "Breathing is controlled.",
          "Learner can perform short continuous sequences.",
        ],
        coachingCues: [
          "Maintain stroke rhythm.",
          "Prioritize control and safety.",
          "Use support when needed.",
        ],
        equipment: [],
        drills: [
          {
            drillKey: "continuous_breaststroke",
            order: 1,
            name: "Continuous Breaststroke",
            instructions:
              "Perform short continuous breaststroke sequences with reduced support. Introduce deep-side work only when the coach determines the learner is ready and safe.",
            equipment: [],
            coachingCues: [
              "Maintain rhythm.",
              "Keep breathing controlled.",
              "Do not progress to deeper water without readiness.",
            ],
            progressionGoal: "Learner demonstrates readiness for deeper-side progression.",
            achievementCriteria: [
              "Stroke remains coordinated.",
              "Breathing remains controlled.",
              "Coach judges the learner ready and safe.",
            ],
          },
        ],
      },
    ],
  },
];

const freestyleClassPlans = [
  {
    classNumber: 1,
    title: "Water Independence",
    objective:
      "Become comfortable in the horizontal position and understand safe stopping.",
    revisionSkillKeys: [],
    newSkillKeys: [
      "horizontal_position",
      "head_down_glide",
      "safe_shallow_water_stop",
    ],
    drills: [
      { skillKey: "horizontal_position", drillKey: "supported_horizontal_position", order: 1 },
      { skillKey: "head_down_glide", drillKey: "head_down_glide", order: 2 },
      { skillKey: "safe_shallow_water_stop", drillKey: "glide_stop", order: 3 },
    ],
    expectedOutcome: [
      "Supported horizontal position is introduced.",
      "Learner attempts a head-down glide.",
      "Learner understands the safe stop sequence.",
    ],
  },
  {
    classNumber: 2,
    title: "Glide & Kick",
    objective:
      "Increase independence in position, wall push, stopping and flutter kick.",
    revisionSkillKeys: [
      "horizontal_position",
      "head_down_glide",
      "safe_shallow_water_stop",
    ],
    newSkillKeys: ["wall_push", "flutter_kick"],
    drills: [
      { skillKey: "wall_push", drillKey: "wall_push_glide", order: 1 },
      { skillKey: "flutter_kick", drillKey: "flutter_kick_with_buoy", order: 2 },
      { skillKey: "safe_shallow_water_stop", drillKey: "glide_stop", order: 3 },
    ],
    expectedOutcome: [
      "Learner becomes more independent in horizontal position.",
      "Learner develops wall push.",
      "Learner begins controlled flutter kick.",
    ],
  },
  {
    classNumber: 3,
    title: "Pull Foundations",
    objective:
      "Develop freestyle pull mechanics and body rotation.",
    revisionSkillKeys: [
      "head_down_glide",
      "safe_shallow_water_stop",
      "flutter_kick",
    ],
    newSkillKeys: ["freestyle_pull", "body_rotation", "kick_pull_coordination"],
    drills: [
      { skillKey: "freestyle_pull", drillKey: "standing_pull", order: 1 },
      { skillKey: "freestyle_pull", drillKey: "one_arm_pull", order: 2 },
      { skillKey: "freestyle_pull", drillKey: "alternate_pulls", order: 3 },
      { skillKey: "kick_pull_coordination", drillKey: "kick_one_arm_pull", order: 4 },
    ],
    expectedOutcome: [
      "Learner understands the pull pathway.",
      "Palm-back finish is introduced.",
      "Learner begins rotating with the pull.",
    ],
  },
  {
    classNumber: 4,
    title: "Breathing Introduction",
    objective:
      "Introduce side breathing while continuing revision of earlier freestyle skills.",
    revisionSkillKeys: [
      "head_down_glide",
      "flutter_kick",
      "freestyle_pull",
      "body_rotation",
    ],
    newSkillKeys: ["side_breathing"],
    drills: [
      { skillKey: "side_breathing", drillKey: "bubble_roll_breathe", order: 1 },
      { skillKey: "side_breathing", drillKey: "one_arm_pull_breathing", order: 2 },
    ],
    expectedOutcome: [
      "Learner is introduced to side breathing.",
      "Learner begins hip-led rotation.",
      "Learner starts connecting bubbles, roll and breath.",
    ],
    notes:
      "Breathing is introduced even when earlier skills remain Developing.",
  },
  {
    classNumber: 5,
    title: "Pull + Breathing",
    objective:
      "Begin coordinating propulsion and breathing with progressively less support.",
    revisionSkillKeys: [
      "side_breathing",
      "freestyle_pull",
      "body_rotation",
    ],
    newSkillKeys: ["side_breathing", "kick_pull_coordination"],
    drills: [
      { skillKey: "side_breathing", drillKey: "one_arm_pull_breathing", order: 1 },
      { skillKey: "kick_pull_coordination", drillKey: "kick_one_arm_pull", order: 2 },
    ],
    expectedOutcome: [
      "Learner begins coordinating propulsion and breathing.",
      "Buoy support can be reduced.",
      "Hip-led rotation is reinforced.",
    ],
  },
  {
    classNumber: 6,
    title: "Reduced Equipment",
    objective:
      "Increase independence in breathing, recovery, rotation and coordination.",
    revisionSkillKeys: [
      "side_breathing",
      "freestyle_pull",
      "body_rotation",
      "kick_pull_coordination",
    ],
    newSkillKeys: ["recovery", "kick_pull_coordination"],
    drills: [
      { skillKey: "recovery", drillKey: "zipper_drill", order: 1 },
      { skillKey: "kick_pull_coordination", drillKey: "kick_alternate_pull", order: 2 },
      { skillKey: "side_breathing", drillKey: "one_arm_pull_breathing", order: 3 },
    ],
    expectedOutcome: [
      "Learner uses less equipment.",
      "Rotation and recovery become more independent.",
      "Kick and pull become increasingly connected.",
    ],
  },
  {
    classNumber: 7,
    title: "Full Coordination",
    objective:
      "Combine kick, pull, rotation and breathing into continuous freestyle.",
    revisionSkillKeys: [
      "flutter_kick",
      "freestyle_pull",
      "body_rotation",
      "recovery",
      "side_breathing",
    ],
    newSkillKeys: ["integrated_freestyle"],
    drills: [
      { skillKey: "integrated_freestyle", drillKey: "continuous_freestyle", order: 1 },
      { skillKey: "integrated_freestyle", drillKey: "breathing_every_fourth_pull", order: 2 },
    ],
    expectedOutcome: [
      "Learner attempts continuous freestyle.",
      "Learner combines kick, pull, rotation and breathing.",
      "Weak components can be isolated briefly and then reconnected.",
    ],
  },
  {
    classNumber: 8,
    title: "Integration & Assessment",
    objective:
      "Assess the learner's current freestyle ability and identify the next progression.",
    revisionSkillKeys: [
      "horizontal_position",
      "flutter_kick",
      "freestyle_pull",
      "body_rotation",
      "recovery",
      "side_breathing",
      "integrated_freestyle",
    ],
    newSkillKeys: ["integrated_freestyle"],
    drills: [
      { skillKey: "integrated_freestyle", drillKey: "continuous_freestyle", order: 1 },
      { skillKey: "integrated_freestyle", drillKey: "breathing_every_fourth_pull", order: 2 },
    ],
    expectedOutcome: [
      "Full freestyle is assessed.",
      "Push, position, kick, pull, breathing and safe stop are assessed.",
      "Achieved and Developing skills are recorded.",
      "A next progression is identified.",
    ],
    notes:
      "Class 8 is an assessment point, not an automatic graduation.",
  },
];

const breaststrokeClassPlans = [
  {
    classNumber: 1,
    title: "Water Independence",
    objective:
      "Develop horizontal position, supported glide, wall push and safe stopping.",
    revisionSkillKeys: [],
    newSkillKeys: [
      "horizontal_position",
      "head_down_glide",
      "safe_stop",
    ],
    drills: [
      { skillKey: "horizontal_position", drillKey: "supported_horizontal_position", order: 1 },
      { skillKey: "head_down_glide", drillKey: "head_down_glide", order: 2 },
      { skillKey: "safe_stop", drillKey: "glide_stop", order: 3 },
    ],
    expectedOutcome: [
      "Learner gains water independence.",
      "Learner understands the safe stop.",
    ],
  },
  {
    classNumber: 2,
    title: "Pull Introduction",
    objective:
      "Introduce breaststroke pull shape and rhythm.",
    revisionSkillKeys: [
      "horizontal_position",
      "head_down_glide",
      "safe_stop",
    ],
    newSkillKeys: ["breaststroke_pull"],
    drills: [
      {
        skillKey: "breaststroke_pull",
        drillKey: "supported_breaststroke_pull",
        order: 1,
      },
    ],
    expectedOutcome: [
      "Learner understands breaststroke pull shape.",
      "Hands remain together in front.",
    ],
  },
  {
    classNumber: 3,
    title: "Reduced Pull Support",
    objective:
      "Perform breaststroke pull with reduced support and introduce kick preparation.",
    revisionSkillKeys: ["breaststroke_pull"],
    newSkillKeys: ["breaststroke_pull"],
    drills: [
      {
        skillKey: "breaststroke_pull",
        drillKey: "reduced_support_breaststroke_pull",
        order: 1,
      },
    ],
    expectedOutcome: [
      "Learner performs pull with reduced support.",
      "Hands return to the front.",
      "Kick-position preparation is introduced.",
    ],
  },
  {
    classNumber: 4,
    title: "Kick Introduction",
    objective:
      "Introduce breaststroke kick mechanics.",
    revisionSkillKeys: ["breaststroke_pull"],
    newSkillKeys: ["breaststroke_kick"],
    drills: [
      {
        skillKey: "breaststroke_kick",
        drillKey: "supported_breaststroke_kick",
        order: 1,
      },
    ],
    expectedOutcome: [
      "Learner is introduced to dorsiflexion.",
      "Learner develops heel recovery.",
      "Learner begins pushing water backward and closing the legs.",
    ],
  },
  {
    classNumber: 5,
    title: "Kick Progression",
    objective:
      "Develop increasingly independent breaststroke kick mechanics.",
    revisionSkillKeys: ["breaststroke_pull", "breaststroke_kick"],
    newSkillKeys: ["breaststroke_kick"],
    drills: [
      {
        skillKey: "breaststroke_kick",
        drillKey: "reduced_support_breaststroke_kick",
        order: 1,
      },
    ],
    expectedOutcome: [
      "Learner uses less support.",
      "Kick finishes with straight legs and toes together.",
      "Board can be removed when ready.",
    ],
  },
  {
    classNumber: 6,
    title: "Pull + Kick",
    objective:
      "Begin coordinating breaststroke pull and kick.",
    revisionSkillKeys: ["breaststroke_pull", "breaststroke_kick"],
    newSkillKeys: ["pull_kick_coordination"],
    drills: [
      {
        skillKey: "pull_kick_coordination",
        drillKey: "two_kicks_one_pull",
        order: 1,
      },
    ],
    expectedOutcome: [
      "Learner begins connecting the stroke rhythm.",
      "Support is progressively reduced.",
    ],
  },
  {
    classNumber: 7,
    title: "Continuous Coordination",
    objective:
      "Develop coordinated breaststroke and breathing recovery.",
    revisionSkillKeys: [
      "breaststroke_pull",
      "breaststroke_kick",
      "pull_kick_coordination",
    ],
    newSkillKeys: ["pull_kick_coordination", "coordinated_breaststroke"],
    drills: [
      {
        skillKey: "pull_kick_coordination",
        drillKey: "one_strong_kick_breathe",
        order: 1,
      },
      {
        skillKey: "coordinated_breaststroke",
        drillKey: "continuous_breaststroke",
        order: 2,
      },
    ],
    expectedOutcome: [
      "Learner demonstrates meaningful coordination.",
      "Learner develops breathing recovery.",
      "Short continuous sequences are introduced.",
    ],
  },
  {
    classNumber: 8,
    title: "Integration & Assessment",
    objective:
      "Assess pull, kick, breathing, timing and water independence.",
    revisionSkillKeys: [
      "breaststroke_pull",
      "breaststroke_kick",
      "pull_kick_coordination",
      "coordinated_breaststroke",
    ],
    newSkillKeys: ["coordinated_breaststroke"],
    drills: [
      {
        skillKey: "coordinated_breaststroke",
        drillKey: "continuous_breaststroke",
        order: 1,
      },
    ],
    expectedOutcome: [
      "Continuous breaststroke is assessed.",
      "Pull, kick, breathing and timing are assessed.",
      "Deep-side work is introduced only if appropriate.",
      "Next progression is recorded.",
    ],
    notes:
      "Class 8 is an assessment point. The learner continues into the next cycle where needed.",
  },
];

const curriculumSeeds = [
  {
    name: "Swimingly Under 5",
    slug: "swimingly-under-5",
    pathway: "under_5",
    description:
      "Foundational water familiarization, confidence, propulsion, doggy paddle, recovery and water safety for under-5 learners.",
    levels: under5Levels,
    classPlans: [],
    notes:
      "Readiness-based developmental pathway. Progression is not rigidly determined by age or class number.",
  },
  {
    name: "Swimingly Adult Freestyle",
    slug: "adult-freestyle",
    pathway: "adult_freestyle",
    description:
      "Adult freestyle pathway from water independence and glide through kick, pull, rotation, breathing, coordination and independent freestyle.",
    levels: freestyleLevels,
    classPlans: freestyleClassPlans,
    notes:
      "Version 1 based on the Swimingly Adult Freestyle curriculum and 8-class teaching roadmap.",
  },
  {
    name: "Swimingly Adult Breaststroke",
    slug: "adult-breaststroke",
    pathway: "adult_breaststroke",
    description:
      "Adult breaststroke pathway from water independence through pull, kick, coordination and deep-side readiness.",
    levels: breaststrokeLevels,
    classPlans: breaststrokeClassPlans,
    notes:
      "Version 1 based on the Swimingly Adult Breaststroke curriculum and 8-class teaching roadmap.",
  },
];

export async function POST() {
  try {
    await connectToDB();

    const results = [];

    for (const seed of curriculumSeeds) {
      const curriculum = await Curriculum.findOneAndUpdate(
        { slug: seed.slug },
        {
          $set: {
            name: seed.name,
            pathway: seed.pathway,
            description: seed.description,
            status: "active",
          },
          $setOnInsert: {
            slug: seed.slug,
          },
        },
        {
          new: true,
          upsert: true,
        }
      );

      const version = await CurriculumVersion.findOneAndUpdate(
        {
          curriculum: curriculum._id,
          versionNumber: 1,
        },
        {
          $set: {
            status: "published",
            title: `${seed.name} — Version 1`,
            description: seed.description,
            levels: seed.levels,
            classPlans: seed.classPlans,
            createdBy: "system-seed",
            publishedBy: "system-seed",
            publishedAt: new Date(),
            notes: seed.notes,
          },
          $setOnInsert: {
            curriculum: curriculum._id,
            versionNumber: 1,
          },
        },
        {
          new: true,
          upsert: true,
        }
      );

      curriculum.activeVersion = version._id;
      await curriculum.save();

      results.push({
        curriculumId: curriculum._id,
        name: curriculum.name,
        slug: curriculum.slug,
        pathway: curriculum.pathway,
        versionId: version._id,
        versionNumber: version.versionNumber,
        levelCount: version.levels.length,
        classPlanCount: version.classPlans.length,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Swimingly curricula seeded successfully.",
      curricula: results,
    });
  } catch (error: any) {
    console.error("Curriculum seed error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error?.message || "Failed to seed Swimingly curricula.",
      },
      { status: 500 }
    );
  }
}