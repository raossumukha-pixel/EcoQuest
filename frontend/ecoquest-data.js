const colleges = [
    { id: 1, name: "Sir M. Visvesvaraya Institute of Technology", shortName: "Sir MVIT", city: "Bengaluru" },
    { id: 2, name: "RV College of Engineering", shortName: "RVCE", city: "Bengaluru" },
    { id: 3, name: "PES University", shortName: "PES", city: "Bengaluru" },
    { id: 4, name: "BMS College of Engineering", shortName: "BMSCE", city: "Bengaluru" },
    { id: 5, name: "Ramaiah Institute of Technology", shortName: "MSRIT", city: "Bengaluru" },
    { id: 6, name: "Bangalore Institute of Technology", shortName: "BIT", city: "Bengaluru" },
    { id: 7, name: "Nitte Meenakshi Institute of Technology", shortName: "NMIT", city: "Bengaluru" },
    { id: 8, name: "Dayananda Sagar College of Engineering", shortName: "DSCE", city: "Bengaluru" },
    { id: 9, name: "CMR Institute of Technology", shortName: "CMRIT", city: "Bengaluru" },
    { id: 10, name: "Jain University", shortName: "JAIN", city: "Bengaluru" },
    { id: 11, name: "Christ University", shortName: "CHRIST", city: "Bengaluru" },
    { id: 12, name: "New Horizon College of Engineering", shortName: "NHCE", city: "Bengaluru" }
];

const students = [
    {
        id: 1,
        name: "Sumukha Rao",
        collegeId: 1,
        points: 1250,
        level: 8,
        missionsCompleted: 18,
        quizzesCompleted: 12,
        ecoCoins: 320
    },
    {
        id: 2,
        name: "Kanchana",
        collegeId: 1,
        points: 1180,
        level: 7,
        missionsCompleted: 16,
        quizzesCompleted: 10,
        ecoCoins: 280
    },
    {
        id: 3,
        name: "Aditya Kumar",
        collegeId: 2,
        points: 1450,
        level: 9,
        missionsCompleted: 21,
        quizzesCompleted: 15,
        ecoCoins: 400
    },
    {
        id: 4,
        name: "Ananya Sharma",
        collegeId: 2,
        points: 1320,
        level: 8,
        missionsCompleted: 19,
        quizzesCompleted: 13,
        ecoCoins: 350
    },
    {
        id: 5,
        name: "Rahul N",
        collegeId: 3,
        points: 1100,
        level: 7,
        missionsCompleted: 14,
        quizzesCompleted: 11,
        ecoCoins: 260
    },
    {
        id: 6,
        name: "Pooja R",
        collegeId: 3,
        points: 980,
        level: 6,
        missionsCompleted: 12,
        quizzesCompleted: 9,
        ecoCoins: 220
    },
    {
        id: 7,
        name: "Vikram S",
        collegeId: 4,
        points: 1600,
        level: 10,
        missionsCompleted: 25,
        quizzesCompleted: 18,
        ecoCoins: 480
    },
    {
        id: 8,
        name: "Sneha M",
        collegeId: 4,
        points: 1380,
        level: 9,
        missionsCompleted: 20,
        quizzesCompleted: 14,
        ecoCoins: 380
    },
    {
        id: 9,
        name: "Arjun",
        collegeId: 5,
        points: 920,
        level: 6,
        missionsCompleted: 11,
        quizzesCompleted: 8,
        ecoCoins: 200
    },
    {
        id: 10,
        name: "Meera",
        collegeId: 5,
        points: 870,
        level: 5,
        missionsCompleted: 10,
        quizzesCompleted: 7,
        ecoCoins: 180
    },
    {
        id: 11,
        name: "Rohan",
        collegeId: 6,
        points: 1250,
        level: 8,
        missionsCompleted: 17,
        quizzesCompleted: 12,
        ecoCoins: 310
    },
    {
        id: 12,
        name: "Ishita",
        collegeId: 6,
        points: 1150,
        level: 7,
        missionsCompleted: 15,
        quizzesCompleted: 10,
        ecoCoins: 270
    },
    {
        id: 13,
        name: "Dev",
        collegeId: 7,
        points: 1050,
        level: 6,
        missionsCompleted: 13,
        quizzesCompleted: 9,
        ecoCoins: 240
    },
    {
        id: 14,
        name: "Nisha",
        collegeId: 7,
        points: 900,
        level: 5,
        missionsCompleted: 11,
        quizzesCompleted: 8,
        ecoCoins: 190
    },
    {
        id: 15,
        name: "Karthik",
        collegeId: 8,
        points: 1450,
        level: 9,
        missionsCompleted: 22,
        quizzesCompleted: 16,
        ecoCoins: 420
    },
    {
        id: 16,
        name: "Aarav",
        collegeId: 8,
        points: 1210,
        level: 7,
        missionsCompleted: 16,
        quizzesCompleted: 11,
        ecoCoins: 290
    },
    {
        id: 17,
        name: "Priya",
        collegeId: 9,
        points: 1020,
        level: 6,
        missionsCompleted: 13,
        quizzesCompleted: 10,
        ecoCoins: 230
    },
    {
        id: 18,
        name: "Sanjay",
        collegeId: 9,
        points: 940,
        level: 5,
        missionsCompleted: 12,
        quizzesCompleted: 8,
        ecoCoins: 210
    },
    {
        id: 19,
        name: "Akshara",
        collegeId: 10,
        points: 1500,
        level: 9,
        missionsCompleted: 23,
        quizzesCompleted: 17,
        ecoCoins: 450
    },
    {
        id: 20,
        name: "Varun",
        collegeId: 11,
        points: 1340,
        level: 8,
        missionsCompleted: 19,
        quizzesCompleted: 13,
        ecoCoins: 360
    }
];


const missions = [
    {
        id: 1,
        title: "Plant a Tree",
        category: "Nature",
        description: "Plant a sapling and help increase green cover.",
        points: 100,
        difficulty: "Easy",
        duration: "30 minutes",
        verification: "Photo",
        icon: "🌳"
    },
    {
        id: 2,
        title: "Plastic-Free Day",
        category: "Waste",
        description: "Avoid single-use plastic for an entire day.",
        points: 80,
        difficulty: "Easy",
        duration: "1 day",
        verification: "Photo/Report",
        icon: "♻️"
    },
    {
        id: 3,
        title: "Water Saver",
        category: "Water",
        description: "Save water by reducing unnecessary usage.",
        points: 60,
        difficulty: "Easy",
        duration: "1 day",
        verification: "Report",
        icon: "💧"
    },
    {
        id: 4,
        title: "Campus Cleanup",
        category: "Cleanliness",
        description: "Participate in cleaning an area of your campus.",
        points: 150,
        difficulty: "Medium",
        duration: "1 hour",
        verification: "Photo",
        icon: "🧹"
    },
    {
        id: 5,
        title: "Recycle Challenge",
        category: "Waste",
        description: "Segregate recyclable waste correctly.",
        points: 100,
        difficulty: "Easy",
        duration: "1 day",
        verification: "Photo",
        icon: "♻️"
    },
    {
        id: 6,
        title: "Walk Instead",
        category: "Transport",
        description: "Walk instead of using a vehicle for a short journey.",
        points: 50,
        difficulty: "Easy",
        duration: "1 day",
        verification: "Report",
        icon: "🚶"
    },
    {
        id: 7,
        title: "Energy Saver",
        category: "Energy",
        description: "Switch off unnecessary lights and electrical devices.",
        points: 70,
        difficulty: "Easy",
        duration: "1 day",
        verification: "Report",
        icon: "⚡"
    },
    {
        id: 8,
        title: "Eco Awareness Campaign",
        category: "Awareness",
        description: "Create awareness about an environmental issue.",
        points: 200,
        difficulty: "Hard",
        duration: "1 day",
        verification: "Photo",
        icon: "📢"
    },
    {
        id: 9,
        title: "Bring Your Own Bottle",
        category: "Plastic",
        description: "Use a reusable bottle instead of disposable bottles.",
        points: 60,
        difficulty: "Easy",
        duration: "1 day",
        verification: "Photo",
        icon: "🫗"
    },
    {
        id: 10,
        title: "Biodiversity Explorer",
        category: "Nature",
        description: "Identify five plants, birds, or insects around your campus.",
        points: 120,
        difficulty: "Medium",
        duration: "1 hour",
        verification: "Photo",
        icon: "🦋"
    },
    {
        id: 11,
        title: "E-Waste Awareness",
        category: "Waste",
        description: "Learn about e-waste and share proper disposal methods.",
        points: 150,
        difficulty: "Medium",
        duration: "1 day",
        verification: "Report",
        icon: "🔋"
    },
    {
        id: 12,
        title: "Green Campus Ambassador",
        category: "Leadership",
        description: "Organize or participate in a sustainability initiative.",
        points: 300,
        difficulty: "Hard",
        duration: "1 week",
        verification: "Teacher Approval",
        icon: "🌍"
    }
];


const games = [
    {
        id: 1,
        name: "Eco Puzzle",
        description: "Solve environmental puzzles by arranging pieces.",
        type: "Puzzle",
        difficulty: "Easy",
        points: 50,
        icon: "🧩",
        route: "puzzle"
    },
    {
        id: 2,
        name: "Green Word Search",
        description: "Find environmental words hidden in the puzzle grid.",
        type: "Word Search",
        difficulty: "Medium",
        points: 75,
        icon: "🔤",
        route: "wordsearch"
    },
    {
        id: 3,
        name: "Eco Quiz Challenge",
        description: "Test your knowledge of climate, wildlife and sustainability.",
        type: "Quiz",
        difficulty: "Medium",
        points: 100,
        icon: "🧠",
        route: "ecoquiz"
    }
];



const quizQuestions = [
    {
        id: 1,
        topic: "Climate Change",
        question: "Which gas is the largest contributor to human-caused global warming?",
        options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"],
        answer: 1,
        explanation: "Carbon dioxide is a major greenhouse gas emitted through fossil fuel combustion and other human activities."
    },
    {
        id: 2,
        topic: "Waste Management",
        question: "Which of these is biodegradable?",
        options: ["Plastic bottle", "Glass", "Banana peel", "Aluminium can"],
        answer: 2,
        explanation: "A banana peel decomposes naturally through biological processes."
    },
    {
        id: 3,
        topic: "Water Conservation",
        question: "Which action helps conserve water?",
        options: [
            "Keeping taps running",
            "Taking longer showers",
            "Fixing leaking taps",
            "Washing vehicles daily"
        ],
        answer: 2,
        explanation: "Repairing leaks prevents unnecessary water loss."
    },
    {
        id: 4,
        topic: "Renewable Energy",
        question: "Which source of energy is renewable?",
        options: ["Coal", "Petroleum", "Solar energy", "Natural gas"],
        answer: 2,
        explanation: "Solar energy comes from sunlight and is renewable."
    },
    {
        id: 5,
        topic: "Biodiversity",
        question: "What is biodiversity?",
        options: [
            "The number of buildings in a city",
            "The variety of living organisms",
            "Only the number of trees",
            "The amount of rainfall"
        ],
        answer: 1,
        explanation: "Biodiversity refers to the variety of life, including plants, animals, microorganisms and ecosystems."
    },
    {
        id: 6,
        topic: "Pollution",
        question: "Which activity contributes significantly to air pollution?",
        options: [
            "Planting trees",
            "Cycling",
            "Burning fossil fuels",
            "Rainwater harvesting"
        ],
        answer: 2,
        explanation: "Burning fossil fuels releases pollutants into the atmosphere."
    },
    {
        id: 7,
        topic: "Forests",
        question: "Why are forests important?",
        options: [
            "They increase pollution",
            "They absorb carbon dioxide and support biodiversity",
            "They eliminate rainfall",
            "They reduce oxygen"
        ],
        answer: 1,
        explanation: "Forests help regulate climate and provide habitats for many species."
    },
    {
        id: 8,
        topic: "Recycling",
        question: "What does the recycling symbol represent?",
        options: [
            "Reduce, reuse, recycle",
            "Burn, bury, discard",
            "Buy, use, throw",
            "Collect, burn, dispose"
        ],
        answer: 0,
        explanation: "The recycling symbol is commonly associated with the reduce, reuse and recycle principles."
    },
    {
        id: 9,
        topic: "Energy",
        question: "Which appliance generally uses energy even when left in standby mode?",
        options: [
            "Unplugged laptop",
            "Standby television",
            "Manual bicycle",
            "Paper notebook"
        ],
        answer: 1,
        explanation: "Some electronics continue consuming power in standby mode."
    },
    {
        id: 10,
        topic: "Sustainability",
        question: "What is the main goal of sustainable development?",
        options: [
            "Use all resources immediately",
            "Meet present needs without compromising future generations",
            "Increase waste production",
            "Eliminate all technology"
        ],
        answer: 1,
        explanation: "Sustainable development balances current needs with future generations' ability to meet their own needs."
    },
    {
        id: 11,
        topic: "Wildlife",
        question: "What is one major threat to wildlife?",
        options: [
            "Habitat destruction",
            "Conservation",
            "Protected forests",
            "Wildlife sanctuaries"
        ],
        answer: 0,
        explanation: "Habitat destruction reduces the places where wildlife can live and survive."
    },
    {
        id: 12,
        topic: "Plastic Pollution",
        question: "Which is a better alternative to a single-use plastic bag?",
        options: [
            "Another disposable bag",
            "Reusable cloth bag",
            "Plastic wrapping",
            "Burning plastic"
        ],
        answer: 1,
        explanation: "Reusable bags reduce the need for disposable plastic bags."
    }
];

const topics = [
    {
        id: 1,
        title: "Climate Change",
        category: "Climate",
        description: "Understand global warming, greenhouse gases and climate impacts.",
        icon: "🌡️",
        lessons: 5
    },
    {
        id: 2,
        title: "Waste Management",
        category: "Waste",
        description: "Learn about waste segregation, recycling and composting.",
        icon: "♻️",
        lessons: 4
    },
    {
        id: 3,
        title: "Water Conservation",
        category: "Water",
        description: "Discover ways to protect freshwater and reduce water wastage.",
        icon: "💧",
        lessons: 4
    },
    {
        id: 4,
        title: "Renewable Energy",
        category: "Energy",
        description: "Explore solar, wind, hydro and other renewable energy sources.",
        icon: "☀️",
        lessons: 5
    },
    {
        id: 5,
        title: "Biodiversity",
        category: "Nature",
        description: "Learn about ecosystems, wildlife and biodiversity conservation.",
        icon: "🦋",
        lessons: 4
    },
    {
        id: 6,
        title: "Sustainable Living",
        category: "Lifestyle",
        description: "Build sustainable habits for everyday life.",
        icon: "🌱",
        lessons: 6
    },
    {
        id: 7,
        title: "Air Pollution",
        category: "Pollution",
        description: "Understand sources, effects and prevention of air pollution.",
        icon: "🌫️",
        lessons: 4
    },
    {
        id: 8,
        title: "Forest Conservation",
        category: "Nature",
        description: "Understand forests, deforestation and ecosystem protection.",
        icon: "🌲",
        lessons: 5
    }
];

const badges = [
    {
        id: 1,
        name: "First Steps",
        description: "Complete your first environmental mission.",
        icon: "🌱",
        requirement: 1,
        type: "missions"
    },
    {
        id: 2,
        name: "Eco Warrior",
        description: "Complete 10 environmental missions.",
        icon: "🛡️",
        requirement: 10,
        type: "missions"
    },
    {
        id: 3,
        name: "Green Champion",
        description: "Complete 25 environmental missions.",
        icon: "🏆",
        requirement: 25,
        type: "missions"
    },
    {
        id: 4,
        name: "Quiz Master",
        description: "Complete 10 quizzes.",
        icon: "🧠",
        requirement: 10,
        type: "quizzes"
    },
    {
        id: 5,
        name: "Planet Protector",
        description: "Earn 1,000 EcoPoints.",
        icon: "🌍",
        requirement: 1000,
        type: "points"
    },
    {
        id: 6,
        name: "Water Guardian",
        description: "Complete 5 water conservation missions.",
        icon: "💧",
        requirement: 5,
        type: "water"
    },
    {
        id: 7,
        name: "Nature Explorer",
        description: "Complete 5 biodiversity missions.",
        icon: "🦋",
        requirement: 5,
        type: "nature"
    },
    {
        id: 8,
        name: "Streak Master",
        description: "Maintain a 7-day activity streak.",
        icon: "🔥",
        requirement: 7,
        type: "streak"
    },
    {
        id: 9,
        name: "Campus Hero",
        description: "Complete 5 campus activities.",
        icon: "🏫",
        requirement: 5,
        type: "campus"
    },
    {
        id: 10,
        name: "Legendary Eco Warrior",
        description: "Earn 5,000 EcoPoints.",
        icon: "👑",
        requirement: 5000,
        type: "points"
    }
];


const ecoTips = [
    "Carry a reusable water bottle instead of buying plastic bottles.",
    "Switch off lights when leaving a room.",
    "Use public transport whenever possible.",
    "Avoid food wastage and take only what you can eat.",
    "Separate wet and dry waste at home.",
    "Use reusable bags while shopping.",
    "Plant native trees and plants.",
    "Take shorter showers to save water.",
    "Unplug chargers when they are not being used.",
    "Walk or cycle for short distances.",
    "Use both sides of paper whenever possible.",
    "Avoid unnecessary printing.",
    "Choose reusable containers instead of disposable packaging.",
    "Participate in campus cleanliness drives.",
    "Spread awareness about environmental protection.",
    "Donate or reuse old clothes instead of throwing them away.",
    "Compost kitchen waste whenever possible.",
    "Avoid burning leaves and garbage.",
    "Protect local plants and wildlife.",
    "Use energy-efficient appliances."
];

const activities = [
    {
        id: 1,
        studentId: 1,
        activity: "Completed Plant a Tree mission",
        points: 100,
        category: "Mission",
        date: "2026-11-25",
        status: "Verified"
    },
    {
        id: 2,
        studentId: 1,
        activity: "Completed Eco Quiz",
        points: 80,
        category: "Game",
        date: "2026-11-24",
        status: "Completed"
    },
    {
        id: 3,
        studentId: 1,
        activity: "Completed Plastic-Free Day",
        points: 80,
        category: "Mission",
        date: "2026-11-23",
        status: "Verified"
    },
    {
        id: 4,
        studentId: 1,
        activity: "Earned Eco Warrior badge",
        points: 50,
        category: "Achievement",
        date: "2026-11-22",
        status: "Unlocked"
    },
    {
        id: 5,
        studentId: 2,
        activity: "Completed Campus Cleanup",
        points: 150,
        category: "Mission",
        date: "2026-11-25",
        status: "Pending Verification"
    }
];


function generateCollegeLeaderboard(students, colleges) {
    const leaderboard = colleges.map(college => {
        const collegeStudents = students.filter(
            student => student.collegeId === college.id
        );

        const totalPoints = collegeStudents.reduce(
            (total, student) => total + student.points,
            0
        );

        return {
            collegeId: college.id,
            collegeName: college.name,
            shortName: college.shortName,
            studentsCount: collegeStudents.length,
            totalPoints: totalPoints,
            averagePoints: collegeStudents.length
                ? Math.round(totalPoints / collegeStudents.length)
                : 0
        };
    });

    return leaderboard.sort((a, b) => b.totalPoints - a.totalPoints);
}