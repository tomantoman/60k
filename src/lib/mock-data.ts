// ТҮР ЗУУРЫН ӨГӨГДӨЛ: жинхэнэ хичээл, хүн, холбоо барих мэдээллээр солино.
import type { Course, Mentor, Professor } from "./types";

export const courses: Course[] = [
  {
    id: "cs101",
    code: "CS101",
    name: "Програмчлалын үндэс",
    department: "Компьютерийн ухаан",
    credits: 3,
    semester: "Both",
    description:
      "Програмчлалын анхан шатны хичээл. Python хэл дээр хувьсагч, нөхцөл, давталт, функц, өгөгдлийн үндсэн бүтцийг үзнэ.",
    topics: ["Python-ы үндэс", "Функц", "Жагсаалт ба толь бичиг", "Файлтай ажиллах"],
    software: [
      { name: "Python 3.12", windows: "native", mac: "native", linux: "native" },
      { name: "VS Code", windows: "native", mac: "native", linux: "native" },
    ],
    professorIds: ["p-bat"],
  },
  {
    id: "ee210",
    code: "EE210",
    name: "Цахилгаан хэлхээний анализ",
    department: "Цахилгааны инженерчлэл",
    credits: 4,
    semester: "Fall",
    description:
      "Тогтмол ба хувьсах гүйдлийн хэлхээний анализ, хэлхээний теорем, шилжилтийн процесс. Симуляцийн лабораторитой.",
    topics: ["Кирхгофын хуулиуд", "Тевенин/Нортон", "Хувьсах гүйдлийн фазор", "Шилжилтийн процесс"],
    software: [
      {
        name: "MATLAB",
        windows: "native",
        mac: "native",
        linux: "native",
        notes: "Их сургуулийн лицензээр ашиглана.",
        alternative: "GNU Octave",
      },
      {
        name: "Multisim",
        windows: "native",
        mac: "none",
        linux: "none",
        notes: "Зөвхөн Windows дээр ажиллана. Mac/Linux хэрэглэгчид вэб хувилбар эсвэл лабораторийн компьютер ашиглана.",
        alternative: "LTspice / Multisim Live (вэб)",
      },
    ],
    professorIds: ["p-saraa"],
  },
  {
    id: "arch150",
    code: "ARCH150",
    name: "Дижитал дизайны студи",
    department: "Архитектур",
    credits: 3,
    semester: "Spring",
    description: "Архитектурын оюутнуудад зориулсан 3D загварчлал ба зураг төслийн үндэс.",
    topics: ["2D зураг төсөл", "3D загварчлал", "Рендер"],
    software: [
      {
        name: "AutoCAD",
        windows: "native",
        mac: "partial",
        linux: "none",
        notes: "Mac хувилбарт хичээлд хэрэглэдэг зарим функц байхгүй.",
        alternative: "LibreCAD / FreeCAD",
      },
      {
        name: "SketchUp",
        windows: "native",
        mac: "native",
        linux: "partial",
        notes: "Linux дээр вэб хувилбарыг ашиглана.",
      },
    ],
    professorIds: ["p-bat", "p-saraa"],
  },
];

export const mentors: Mentor[] = [
  {
    id: "m-tuvshin",
    name: "Э. Түвшин",
    program: "Компьютерийн ухааны магистр",
    year: 1,
    bio: "CS101-ийг нэгдүгээр курстээ үзсэн бөгөөд түүнээс хойш туслах багшаар ажиллаж байна. Алдаа засах, сурах төлөвлөгөө гаргахад туслахад бэлэн.",
    contact: "tuvshin@example.edu",
    mentorsCourseIds: ["cs101"],
    availability: "Мягмар/Пүрэв орой",
    grades: [{ courseId: "cs101", grade: "A", semester: "2022 намар", verified: true }],
    skills: [
      { name: "Python", level: 5, evaluatedBy: "Кодын шалгалт (түр)" },
      { name: "Заах / тайлбарлах", level: 4 },
    ],
  },
  {
    id: "m-nomin",
    name: "Б. Номин",
    program: "Цахилгааны инженерчлэлийн магистр",
    year: 2,
    bio: "Хэлхээ болон MATLAB. Хуучин лабораторийн тэмдэглэлээ хуваалцаж, шалгалтын бодлогуудыг хамт бодож өгнө.",
    contact: "nomin@example.edu",
    mentorsCourseIds: ["ee210", "arch150"],
    availability: "Амралтын өдрүүд",
    grades: [
      { courseId: "ee210", grade: "A", semester: "2021 намар", verified: true },
      { courseId: "arch150", grade: "A-", semester: "2022 хавар", verified: false },
    ],
    skills: [
      { name: "MATLAB", level: 4 },
      { name: "Хэлхээний симуляци", level: 5 },
      { name: "SketchUp", level: 3 },
    ],
  },
];

export const professors: Professor[] = [
  {
    id: "p-bat",
    name: "Д. Бат-Эрдэнэ, доктор",
    title: "Дэд профессор",
    department: "Компьютерийн ухаан",
    email: "bat-erdene@example.edu",
    office: "1-р байр, 204 тоот",
    officeHours: "Даваа 14:00–16:00",
    courseIds: ["cs101", "arch150"],
    teachingStyle: {
      format: "Лекц + долоо хоног бүрийн практик лаборатори",
      assessment: "Долоо хоногийн даалгавар 40%, явцын шалгалт 20%, бие даалт 40%",
      description:
        "Лекцэн дээр шууд код бичиж харуулдаг бөгөөд оюутнууд дагаж бичихийг хүсдэг. Цээжлэхээс илүү ойлгохыг чухалчилдаг.",
    },
    advice: [
      "Лекц болгонд зөөврийн компьютераа авчир.",
      "Бие даалтаа эрт эхлүүл: дүнгийн хамгийн их хувийг эзэлдэг.",
    ],
  },
  {
    id: "p-saraa",
    name: "Г. Сараа, доктор",
    title: "Профессор",
    department: "Цахилгааны инженерчлэл",
    email: "saraa@example.edu",
    officeHours: "Урьдчилан цаг товлоно (эхлээд имэйл бич)",
    courseIds: ["ee210", "arch150"],
    teachingStyle: {
      format: "Уламжлалт лекц ба бодлого бодох цаг",
      assessment: "Лаборатори 30%, хоёр шалгалт 70%",
      description: "Самбар дээр олон жишээ бодож үзүүлдэг. Шалгалтын бодлогууд гэрийн даалгаврын хэв маягийг дагадаг.",
    },
    advice: [
      "Гэрийн даалгаврын бодлого бүрийг бод: шалгалт тэдгээр дээр суурилдаг.",
      "Лаборатори бүрийн өмнө лабораторийн гарын авлагаа уншаарай.",
    ],
  },
];
