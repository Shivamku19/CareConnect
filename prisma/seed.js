require("dotenv/config");
const dns = require("dns");
const ws = require("ws");
const { neonConfig } = require("@neondatabase/serverless");
const { PrismaNeon } = require("@prisma/adapter-neon");
const { PrismaClient } = require("@prisma/client");

// Fallback DNS resolver using public DNS when local OS resolver refuses Neon hostnames
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const origLookup = dns.lookup;
dns.lookup = function (hostname, options, cb) {
  if (typeof options === "function") {
    cb = options;
    options = {};
  }
  origLookup(hostname, options, (err, addr, fam) => {
    if (!err) return cb(null, addr, fam);
    dns.resolve4(hostname, (e2, addrs) => {
      if (e2 || !addrs?.length) return cb(err);
      if (options && options.all) {
        return cb(
          null,
          addrs.map((a) => ({ address: a, family: 4 })),
        );
      }
      return cb(null, addrs[0], 4);
    });
  });
};

neonConfig.webSocketConstructor = ws;

const DOCTORS = [
  // 1. General Medicine
  {
    clerkUserId: "seed_doc_general_medicine_1",
    email: "arvind.kulkarni@careconnect.in",
    name: "Arvind Kulkarni",
    specialty: "General Medicine",
    experience: 14,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (General Medicine) from Seth GS Medical College & KEM Hospital, Mumbai. Senior Consultant Physician in Pune with 14 years of experience managing fever clinics, diabetes, hypertension, thyroid disorders, and preventive adult health check-ups across Indian families. Fluent in English, Hindi, and Marathi.",
  },
  {
    clerkUserId: "seed_doc_general_medicine_2",
    email: "meera.iyer@careconnect.in",
    name: "Meera Iyer",
    specialty: "General Medicine",
    experience: 11,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Internal Medicine) from Madras Medical College, Chennai. Practices in Bengaluru focusing on lifestyle diseases, seasonal viral infections, metabolic syndrome, and holistic family medicine tailored to Indian dietary and lifestyle patterns. Consults in English, Tamil, Hindi, and Kannada.",
  },

  // 2. Cardiology
  {
    clerkUserId: "seed_doc_cardiology_1",
    email: "rajesh.sharma@careconnect.in",
    name: "Rajeshwar Sharma",
    specialty: "Cardiology",
    experience: 18,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DM (Cardiology) from AIIMS, New Delhi. Senior Interventional Cardiologist in Gurugram specializing in preventive cardiology, coronary artery disease, hypertension management, and post-angioplasty cardiac rehabilitation for Indian patients. Fluent in Hindi and English.",
  },
  {
    clerkUserId: "seed_doc_cardiology_2",
    email: "kavitha.nair@careconnect.in",
    name: "Kavitha Nair",
    specialty: "Cardiology",
    experience: 13,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DM (Cardiology) from Sree Chitra Tirunal Institute (SCTIMST), Thiruvananthapuram. Practices in Kochi with expertise in heart failure clinics, arrhythmias, echocardiography review, and women's cardiovascular wellness across India. Consults in English and Malayalam.",
  },

  // 3. Dermatology
  {
    clerkUserId: "seed_doc_dermatology_1",
    email: "ananya.deshmukh@careconnect.in",
    name: "Ananya Deshmukh",
    specialty: "Dermatology",
    experience: 10,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (DVL) from Grant Medical College & JJ Hospital, Mumbai. Consultant Dermatologist and Trichologist treating acne, melasma, fungal infections, eczema, psoriasis, and hair loss specific to Indian skin types and tropical climates. Fluent in Hindi, Marathi, and English.",
  },
  {
    clerkUserId: "seed_doc_dermatology_2",
    email: "rohan.banerjee@careconnect.in",
    name: "Rohan Banerjee",
    specialty: "Dermatology",
    experience: 9,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Dermatology) from Medical College Kolkata. Practices in Salt Lake, Kolkata, specializing in clinical dermatology, vitiligo management, allergic skin disorders, and evidence-based skincare routines suited for humid Indian weather. Consults in Bengali, Hindi, and English.",
  },

  // 4. Endocrinology
  {
    clerkUserId: "seed_doc_endocrinology_1",
    email: "siddharth.agarwal@careconnect.in",
    name: "Siddharth Agarwal",
    specialty: "Endocrinology",
    experience: 15,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DM (Endocrinology) from PGIMER, Chandigarh. Consultant Endocrinologist in New Delhi focusing on Type 1 & Type 2 diabetes reversal strategies, PCOS, hypothyroidism, and gestational diabetes tailored around Indian vegetarian and non-vegetarian diets.",
  },
  {
    clerkUserId: "seed_doc_endocrinology_2",
    email: "lakshmi.subramanian@careconnect.in",
    name: "Lakshmi Subramanian",
    specialty: "Endocrinology",
    experience: 12,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DM (Endocrinology) from Christian Medical College (CMC), Vellore. Practices in Chennai with deep expertise in thyroid disorders, adrenal and pituitary conditions, osteoporosis, and pediatric growth disorders. Fluent in Tamil, English, and Hindi.",
  },

  // 5. Gastroenterology
  {
    clerkUserId: "seed_doc_gastroenterology_1",
    email: "vikram.patel@careconnect.in",
    name: "Vikramaditya Patel",
    specialty: "Gastroenterology",
    experience: 16,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DM (Gastroenterology) from B.J. Medical College, Ahmedabad. Senior Gastroenterologist and Hepatologist managing fatty liver (MASLD), acidity/GERD, IBS, inflammatory bowel disease, and viral hepatitis across Gujarat and pan-India teleconsultations.",
  },
  {
    clerkUserId: "seed_doc_gastroenterology_2",
    email: "nandini.rao@careconnect.in",
    name: "Nandini Rao",
    specialty: "Gastroenterology",
    experience: 11,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DNB (Medical Gastroenterology) from NIMS, Hyderabad. Practices in Jubilee Hills, Hyderabad, specializing in chronic constipation, celiac disease, pancreatitis, and gut-microbiome nutrition suited to South and North Indian cuisines. Fluent in Telugu, Hindi, and English.",
  },

  // 6. Neurology
  {
    clerkUserId: "seed_doc_neurology_1",
    email: "karthik.krishnamurthy@careconnect.in",
    name: "Karthik Krishnamurthy",
    specialty: "Neurology",
    experience: 17,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, DM (Neurology) from NIMHANS, Bengaluru. Senior Neurologist in Indiranagar, Bengaluru, with extensive experience treating migraine, epilepsy, stroke recovery, Parkinson's disease, and peripheral neuropathy. Consults in English, Kannada, Tamil, and Hindi.",
  },
  {
    clerkUserId: "seed_doc_neurology_2",
    email: "shalini.verma@careconnect.in",
    name: "Shalini Verma",
    specialty: "Neurology",
    experience: 12,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Medicine), DM (Neurology) from King George's Medical University (KGMU), Lucknow. Practices in Noida specializing in headache clinics, vertigo, neuro-rehabilitation, and memory disorders for elderly Indian patients. Fluent in Hindi and English.",
  },

  // 7. Obstetrics & Gynecology
  {
    clerkUserId: "seed_doc_obgyn_1",
    email: "priyanka.joshi@careconnect.in",
    name: "Priyanka Joshi",
    specialty: "Obstetrics & Gynecology",
    experience: 15,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MS (OBGYN), DGO from Lokmanya Tilak Municipal Medical College (Sion Hospital), Mumbai. Senior Gynecologist and Obstetrician supporting high-risk pregnancy care, PCOS management, antenatal counseling, and menstrual wellness for Indian women.",
  },
  {
    clerkUserId: "seed_doc_obgyn_2",
    email: "deepa.menon@careconnect.in",
    name: "Deepa Menon",
    specialty: "Obstetrics & Gynecology",
    experience: 13,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Obstetrics & Gynecology) from JIPMER, Puducherry. Practices in Chennai offering compassionate care in fertility guidance, painless delivery planning, perimenopause support, and adolescent gynecology. Fluent in Malayalam, Tamil, Hindi, and English.",
  },

  // 8. Oncology
  {
    clerkUserId: "seed_doc_oncology_1",
    email: "manish.bhattacharya@careconnect.in",
    name: "Manish Bhattacharya",
    specialty: "Oncology",
    experience: 19,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DM (Medical Oncology) from Tata Memorial Hospital, Mumbai. Senior Medical Oncologist in Mumbai providing second opinions, chemotherapy planning, targeted therapy guidance, and survivorship care for breast, lung, and gastrointestinal cancers.",
  },
  {
    clerkUserId: "seed_doc_oncology_2",
    email: "swati.reddy@careconnect.in",
    name: "Swati Reddy",
    specialty: "Oncology",
    experience: 14,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Radiation Oncology) from Kidwai Memorial Institute of Oncology, Bengaluru. Practices in Hyderabad focusing on precision radiotherapy counseling, head-and-neck oncology, cervical cancer screening, and palliative symptom care. Fluent in Telugu, Hindi, and English.",
  },

  // 9. Ophthalmology
  {
    clerkUserId: "seed_doc_ophthalmology_1",
    email: "raghav.natarajan@careconnect.in",
    name: "Raghavendra Natarajan",
    specialty: "Ophthalmology",
    experience: 16,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MS (Ophthalmology) from Sankara Nethralaya / Madras Medical College, Chennai. Senior Eye Specialist experienced in cataract evaluation, diabetic retinopathy screening, glaucoma management, and digital eye strain counseling for Indian professionals.",
  },
  {
    clerkUserId: "seed_doc_ophthalmology_2",
    email: "aditi.kapoor@careconnect.in",
    name: "Aditi Kapoor",
    specialty: "Ophthalmology",
    experience: 10,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Ophthalmology) from Dr. R.P. Centre for Ophthalmic Sciences, AIIMS New Delhi. Practices in South Delhi specializing in dry-eye syndrome, LASIK/refractive surgery consultations, allergic conjunctivitis, and pediatric vision care.",
  },

  // 10. Orthopedics
  {
    clerkUserId: "seed_doc_orthopedics_1",
    email: "harish.rathore@careconnect.in",
    name: "Harishvardhan Rathore",
    specialty: "Orthopedics",
    experience: 17,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MS (Orthopedics) from SMS Medical College, Jaipur. Senior Orthopedic & Joint Replacement Surgeon in Jaipur treating knee osteoarthritis, lumbar spondylosis, slip disc, sports ligament injuries, and post-fracture rehabilitation across Rajasthan and India.",
  },
  {
    clerkUserId: "seed_doc_orthopedics_2",
    email: "sneha.kamat@careconnect.in",
    name: "Sneha Kamat",
    specialty: "Orthopedics",
    experience: 11,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MS (Ortho), DNB from St. John's Medical College, Bengaluru. Practices in Bengaluru focusing on ergonomics-related neck and back pain, frozen shoulder, tendonitis, and non-surgical physiotherapy-guided orthopedic recovery. Fluent in Konkani, Kannada, Hindi, and English.",
  },

  // 11. Pediatrics
  {
    clerkUserId: "seed_doc_pediatrics_1",
    email: "nikhil.chatterjee@careconnect.in",
    name: "Nikhil Chatterjee",
    specialty: "Pediatrics",
    experience: 15,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Pediatrics) from Institute of Child Health, Kolkata. Senior Pediatrician with 15 years of experience in newborn care, IAP immunization schedules, childhood nutrition, seasonal fevers, and pediatric respiratory infections. Fluent in Bengali, Hindi, and English.",
  },
  {
    clerkUserId: "seed_doc_pediatrics_2",
    email: "pooja.hegde@careconnect.in",
    name: "Pooja Hegde",
    specialty: "Pediatrics",
    experience: 10,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Pediatrics) from Kasturba Medical College (KMC), Manipal. Practices in Mangaluru & Bengaluru specializing in infant feeding guidance, developmental milestone tracking, childhood allergies, and adolescent wellness. Consults in Kannada, Tulu, Hindi, and English.",
  },

  // 12. Psychiatry
  {
    clerkUserId: "seed_doc_psychiatry_1",
    email: "devika.sengupta@careconnect.in",
    name: "Devika Sengupta",
    specialty: "Psychiatry",
    experience: 13,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Psychiatry) from NIMHANS, Bengaluru. Consultant Psychiatrist providing culturally sensitive mental healthcare for anxiety, depression, workplace burnout, sleep disorders, and obsessive-compulsive disorder for Indian adults and students.",
  },
  {
    clerkUserId: "seed_doc_psychiatry_2",
    email: "amitabh.tiwari@careconnect.in",
    name: "Amitabh Tiwari",
    specialty: "Psychiatry",
    experience: 16,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Psychiatry) from Central Institute of Psychiatry (CIP), Ranchi. Practices in Lucknow & New Delhi with expertise in stress management, bipolar disorder, geriatric mental health, and family counseling in Hindi and English.",
  },

  // 13. Pulmonology
  {
    clerkUserId: "seed_doc_pulmonology_1",
    email: "sanjay.malhotra@careconnect.in",
    name: "Sanjay Malhotra",
    specialty: "Pulmonology",
    experience: 18,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Pulmonary Medicine) from Vallabhbhai Patel Chest Institute, University of Delhi. Senior Pulmonologist in New Delhi specializing in asthma, COPD, pollution-induced bronchitis, sleep apnea, and post-TB lung recovery across North India.",
  },
  {
    clerkUserId: "seed_doc_pulmonology_2",
    email: "rashmi.venkatesh@careconnect.in",
    name: "Rashmi Venkatesh",
    specialty: "Pulmonology",
    experience: 12,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DM (Pulmonary & Critical Care) from CMC, Vellore. Practices in Bengaluru managing allergic rhinitis, interstitial lung disease, chronic cough evaluation, and pulmonary rehabilitation. Fluent in Kannada, Tamil, Hindi, and English.",
  },

  // 14. Radiology
  {
    clerkUserId: "seed_doc_radiology_1",
    email: "prashant.sinha@careconnect.in",
    name: "Prashant Sinha",
    specialty: "Radiology",
    experience: 14,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Radiodiagnosis) from Maulana Azad Medical College (MAMC), New Delhi. Senior Consultant Radiologist offering thorough second-opinion consultations on MRI, CT, ultrasound, and PET-CT scan reports for patients across India.",
  },
  {
    clerkUserId: "seed_doc_radiology_2",
    email: "bhavana.choudhary@careconnect.in",
    name: "Bhavana Choudhary",
    specialty: "Radiology",
    experience: 11,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD, DNB (Radiology) from Seth GS Medical College & KEM Hospital, Mumbai. Practices in Pune specializing in women's imaging, anomaly scan review, breast mammography interpretation, and musculoskeletal MRI consultations.",
  },

  // 15. Urology
  {
    clerkUserId: "seed_doc_urology_1",
    email: "gaurav.mishra@careconnect.in",
    name: "Gaurav Mishra",
    specialty: "Urology",
    experience: 15,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MS, MCh (Urology) from Institute of Medical Sciences, BHU, Varanasi. Senior Urologist in Noida & Delhi NCR specializing in kidney stone prevention and treatment, prostate enlargement (BPH), recurrent UTIs, and men's urological health.",
  },
  {
    clerkUserId: "seed_doc_urology_2",
    email: "divya.pillai@careconnect.in",
    name: "Divya Pillai",
    specialty: "Urology",
    experience: 12,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MS, MCh (Urology) from Government Medical College, Kozhikode. Practices in Kochi focusing on female urology, overactive bladder, urinary incontinence, and minimally invasive renal stone counseling. Fluent in Malayalam, English, and Hindi.",
  },

  // 16. Other
  {
    clerkUserId: "seed_doc_other_1",
    email: "suresh.gokhale@careconnect.in",
    name: "Suresh Gokhale",
    specialty: "Other",
    experience: 16,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MS (ENT - Otorhinolaryngology) from Armed Forces Medical College (AFMC), Pune. Senior ENT & Integrative Care Specialist treating sinusitis, tonsillitis, tinnitus, vertigo, and preventive lifestyle wellness for families across India.",
  },
  {
    clerkUserId: "seed_doc_other_2",
    email: "kaveri.narayanan@careconnect.in",
    name: "Kaveri Narayanan",
    specialty: "Other",
    experience: 12,
    credentialUrl: "https://www.nmc.org.in/information-desk/indian-medical-register/",
    description:
      "MBBS, MD (Community & Family Medicine) from JIPMER, Puducherry. Practices in Chennai specializing in preventive geriatrics, travel medicine, chronic pain rehabilitation, and integrative nutritional counseling rooted in Indian healthcare practices.",
  },
];

async function main() {
  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  // 04:00 UTC (9:30 AM IST) to 14:00 UTC (7:30 PM IST) ensures startTime < endTime on same calendar day in UTC & IST
  const defaultStartTime = new Date("2026-01-01T04:00:00.000Z");
  const defaultEndTime = new Date("2026-01-01T14:00:00.000Z");

  try {
    let upsertedCount = 0;

    for (const doc of DOCTORS) {
      const user = await prisma.user.upsert({
        where: { clerkUserId: doc.clerkUserId },
        update: {
          email: doc.email,
          name: doc.name,
          role: "DOCTOR",
          specialty: doc.specialty,
          experience: doc.experience,
          credentialUrl: doc.credentialUrl,
          description: doc.description,
          verificationStatus: "VERIFIED",
        },
        create: {
          clerkUserId: doc.clerkUserId,
          email: doc.email,
          name: doc.name,
          role: "DOCTOR",
          specialty: doc.specialty,
          experience: doc.experience,
          credentialUrl: doc.credentialUrl,
          description: doc.description,
          verificationStatus: "VERIFIED",
        },
      });

      const existingAvailability = await prisma.availability.findFirst({
        where: { doctorId: user.id },
      });

      if (!existingAvailability) {
        await prisma.availability.create({
          data: {
            doctorId: user.id,
            startTime: defaultStartTime,
            endTime: defaultEndTime,
            status: "AVAILABLE",
          },
        });
      }

      upsertedCount += 1;
    }

    console.log(`Seeded ${upsertedCount} verified Indian doctors across all specialties.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Failed to seed doctors:", err);
  process.exit(1);
});
