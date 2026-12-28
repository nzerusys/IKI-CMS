const beneficiaries = [
  {
    id: "chisomo-banda",
    name: "Chisomo Banda",
    category: "Graduates",
    type: "Graduate — Nursing",
    program: "IKI School Fees Support Initiative",
    location: "Zomba District",
    year: "2021–2024",
    status: "Graduated",
    photo:
      "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=600&q=80",
    summary:
      "Full tuition support through four years of nursing college — now a registered nurse serving her community.",
    story:
      "Chisomo was the first in her family to attend university, but her family could not afford tuition after her second year. IKI stepped in with full school fees support, books, and a monthly stipend so she could continue at the Malawi College of Health Sciences. Four years later, she graduated top of her cohort and is now working at Zomba Central Hospital. She still volunteers with IKI on maternal health studies during her off days.",
    supportProvided: [
      "Full tuition fees for four academic years",
      "Monthly stipend for accommodation and meals",
      "Textbooks, clinical uniforms, and exam fees",
      "Mentorship from IKI's health research team",
    ],
    impact: [
      "First person in her extended family to earn a university degree",
      "Now supports two younger siblings through school",
      "Delivers maternal care to over 200 mothers each month",
      "Volunteers as a community health advocate in her home village",
    ],
    outcome:
      "Graduated in 2024 with a BSc in Nursing; now a registered nurse at Zomba Central Hospital.",
    quote:
      "IKI didn't just pay my fees — they believed in me. Today I am a nurse because someone invested in my knowledge.",
  },
  {
    id: "madalitso-phiri",
    name: "Madalitso Phiri",
    category: "Students",
    type: "Student — Form 4",
    program: "IKI School Fees Support Initiative",
    location: "Machinga District",
    year: "2023–present",
    status: "Ongoing",
    photo:
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=600&q=80",
    summary:
      "A bright secondary school student whose fees, uniform, and learning materials are fully covered by IKI.",
    story:
      "Madalitso lost his father in 2022, and his mother — a small-scale farmer — could no longer afford his school fees. His head teacher referred him to IKI's School Fees Support Initiative. IKI now covers all his fees, provides a school uniform and exercise books every term, and checks in with his teachers each term to track his performance. He is now preparing for his national Form 4 exams and hopes to study statistics at university.",
    supportProvided: [
      "Full school fees for the remaining two years of secondary school",
      "School uniform and exercise books every term",
      "Bicycle for the 9 km journey to school",
      "Termly check-ins with teachers to track progress",
    ],
    impact: [
      "Currently ranked in the top 5 of his class",
      "Regular attendance — no missed school days since 2023",
      "Now mentors younger students in his village with homework",
      "Plans to study statistics at the University of Malawi",
    ],
    outcome:
      "On track to graduate from secondary school in 2026 and qualify for university entrance.",
    quote:
      "I used to walk 9 km to school and arrive late. Now I arrive early and I am always in class. I want to become a statistician.",
  },
  {
    id: "thandiwe-mvula",
    name: "Thandiwe Mvula",
    category: "Graduates",
    type: "Graduate — Education",
    program: "IKI University Scholarship",
    location: "Zomba District",
    year: "2019–2023",
    status: "Graduated",
    photo:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80",
    summary:
      "Four-year university scholarship leading to a Bachelor of Education — now teaching in a rural secondary school.",
    story:
      "Thandiwe was awarded IKI's University Scholarship in 2019. The scholarship covered her full tuition, accommodation, and a book allowance through her Bachelor of Education at Chancellor College. During her studies she interned with IKI's education research team, contributing to field data collection for the National Reading Program. Today she teaches English and Chichewa at a rural secondary school in Zomba, bringing the same energy she learned at IKI into her own classroom.",
    supportProvided: [
      "Full four-year university tuition",
      "On-campus accommodation and meal allowance",
      "Annual book and laptop allowance",
      "Two research internships with IKI's education team",
    ],
    impact: [
      "Now teaches 180 students each year at a rural school",
      "Started a reading club that reaches 40 students weekly",
      "Trained 6 local youth as after-school reading coaches",
      "Continues to volunteer for IKI's education surveys",
    ],
    outcome:
      "Graduated in 2023 with a Bachelor of Education; currently teaching at Mwala Secondary School in Zomba.",
    quote:
      "The scholarship gave me a degree and a career. Teaching is how I pay it forward.",
  },
  {
    id: "kondwani-nkhoma",
    name: "Kondwani Nkhoma",
    category: "Graduates",
    type: "Research Fellow",
    program: "Young Researchers Fellowship",
    location: "Ntcheu District",
    year: "2022–2024",
    status: "Completed",
    photo:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80",
    summary:
      "A two-year paid fellowship in field research — now a full-time Data Manager at IKI.",
    story:
      "Kondwani joined IKI as a Young Researchers Fellow in 2022 — a paid two-year program designed to train young Malawians in field research, data collection, and analysis. Over 24 months he worked on four national studies, learned R and Stata, and completed the World Bank's impact evaluation certificate. His mentor at IKI recommended him for the open Data Manager position when the fellowship ended. He now leads field data teams across 12 districts.",
    supportProvided: [
      "Paid two-year research fellowship",
      "Training in R, Stata, ODK, and SurveyCTO",
      "Sponsored World Bank impact evaluation certificate",
      "Mentorship from senior IKI researchers",
    ],
    impact: [
      "Worked on four national research projects during the fellowship",
      "Now a full-time Data Manager at IKI",
      "Trains 100+ field enumerators each year",
      "Publishes field data lessons through IKI's working papers",
    ],
    outcome:
      "Completed the fellowship in 2024 and now works full-time at IKI as Data Manager.",
    quote:
      "The fellowship was a job, a school, and a family at the same time. I don't think I'd be where I am without it.",
  },
  {
    id: "yamikani-jere",
    name: "Yamikani Jere",
    category: "Students",
    type: "Student — Form 3",
    program: "Girls' Education Fund",
    location: "Neno District",
    year: "2024–present",
    status: "Ongoing",
    photo:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80",
    summary:
      "A Form 3 student whose schooling is supported through IKI's Girls' Education Fund.",
    story:
      "Yamikani's family could not keep her in school after her mother became ill. She was on the verge of dropping out when a local teacher nominated her for IKI's Girls' Education Fund. IKI paid her outstanding fees, provided sanitary supplies for the whole year, and connected her with a female mentor who meets with her monthly. Her school reports have improved every term since — she now hopes to become a lawyer.",
    supportProvided: [
      "Outstanding school fees paid and future fees covered",
      "A full year's supply of sanitary products",
      "School uniform and shoes",
      "Monthly mentorship sessions with a female professional",
    ],
    impact: [
      "Back in school and progressing to Form 3",
      "No missed school days due to lack of supplies",
      "Top 10 of her class in the last three terms",
      "Actively mentors younger girls in her village",
    ],
    outcome:
      "Currently in Form 3, on track to complete secondary school in 2026.",
    quote:
      "I thought my school days were finished. Now I know they've only just started.",
  },
  {
    id: "blessings-tembo",
    name: "Blessings Tembo",
    category: "Graduates",
    type: "Trainee — Digital Skills",
    program: "Youth Digital Skills Training",
    location: "Blantyre",
    year: "2023",
    status: "Completed",
    photo:
      "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&w=600&q=80",
    summary:
      "Trained in digital data collection tools — now employed as an enumerator and data clerk.",
    story:
      "Blessings completed IKI's Youth Digital Skills Training program — a three-month course covering ODK, SurveyCTO, basic data cleaning, and field ethics. He was one of 40 trainees in the 2023 cohort. Within a month of finishing, he was hired as an enumerator on a national education study, and by the end of the year he had progressed to data clerk. He now works with IKI's data team on multiple projects.",
    supportProvided: [
      "Three-month free digital data collection training",
      "Certificate in ODK, SurveyCTO, and field ethics",
      "Personal tablet during the course and for the first 6 months after",
      "Paid internship placement on an active research project",
    ],
    impact: [
      "Now employed full-time as a data clerk",
      "Worked on three national studies in under two years",
      "Supports his younger brother's school fees from his income",
      "Trains new enumerators during field deployments",
    ],
    outcome:
      "Completed training in 2023, now working as a data clerk on IKI projects.",
    quote:
      "I finished school with nothing to do. IKI gave me a skill, then a job. Now I pay for my brother's school fees.",
  },
  {
    id: "chikondi-village-borehole",
    name: "Chikondi Village Community",
    category: "Community",
    type: "Community Group",
    program: "Clean Water Initiative — Chikondi Village",
    location: "Dedza District",
    year: "2022",
    status: "Completed",
    photo:
      "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?auto=format&fit=crop&w=900&q=80",
    summary:
      "A borehole and community water committee now serving more than 1,200 residents.",
    story:
      "During a rural land development project, IKI's field team learned that women and children in Chikondi Village were walking over 4 km each way to fetch water. IKI worked with the village committee and local government to sink a borehole at the centre of the village. A water committee was trained in maintenance and repair, and a small parts fund was established so the community can keep the borehole running for years to come.",
    supportProvided: [
      "Full construction of a borehole in the village centre",
      "Water committee training (12 local members)",
      "Spare parts fund for the first three years",
      "Community training on hygiene and water safety",
    ],
    impact: [
      "Over 1,200 residents now have clean water within 500 metres",
      "Women and girls save up to 3 hours per day",
      "School attendance among girls has increased by an estimated 25%",
      "Water-borne illnesses reported by the village clinic have dropped",
    ],
    outcome:
      "Borehole operational since 2022; committee independently manages maintenance.",
    quote:
      "Before, our daughters walked for water instead of going to school. Now they go to class first, and water comes after.",
  },
  {
    id: "mangochi-learning-centre",
    name: "Mangochi Community Learning Centre",
    category: "Community",
    type: "Community Group",
    program: "Community Learning Centre — Mangochi",
    location: "Mangochi District",
    year: "2023",
    status: "Completed",
    photo:
      "https://images.unsplash.com/photo-1497486751825-1233686d5d80?auto=format&fit=crop&w=900&q=80",
    summary:
      "A solar-powered study space and library that now serves 300+ children after school.",
    story:
      "Many children in rural Mangochi had no safe place to study after dark. IKI partnered with the local primary school and community leaders to convert an unused classroom into a learning centre. The centre was fitted with solar lighting, a small library of donated books, and desks built by local carpenters. Three local youth were trained as study supervisors, and the centre runs free after-school sessions five days a week.",
    supportProvided: [
      "Solar lighting and battery system",
      "Library of 400+ donated books",
      "Desks and chairs built by local carpenters",
      "Three trained local study supervisors",
    ],
    impact: [
      "Over 300 children use the centre each week",
      "Literacy rates among regular users have noticeably improved",
      "Local youth now have paid study-supervisor roles",
      "Parents report calmer, more focused learners at home",
    ],
    outcome:
      "Learning centre opened in 2023; community manages day-to-day operations with continued IKI support.",
    quote:
      "At home there is no light to read by. Here there is light, books, and someone to help. My grades are better now.",
  },
];

export default beneficiaries;