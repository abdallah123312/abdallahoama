import React, { useState, useEffect } from "react";
import { Play, Lock, Unlock, X, Loader2, BookOpen, ChevronDown, ChevronLeft, Search, Sparkles, Video, User, Phone, KeyRound, LogOut, Facebook, MessageCircle, CheckCircle2, Circle, ClipboardCheck, Award, Bell, Settings, Bot, Send, Upload, Wallet, FileCheck, Flame, Trophy, Target, Megaphone, Home } from "lucide-react";
import { toast } from "sonner";
import { dbGet, dbSet, normalizeSubjects, compressImage, setTeacherScope, teacherScope, contentKey, studentsKey, submissionsKey, paymentsKey, quizResultsKey, redemptionsKey, announcementsKey, TEACHERS_KEY, STUDENT_INDEX_KEY, FOUNDER_UID } from "./storage";
import { auth } from "./firebase";
import { GRADES } from "./grades";
import { requestNotificationPermission } from "./onesignal";
import { registerStudent, loginStudent, logout as authLogout, onAuthChange, changePassword } from "./auth";

const COLORS = {
  ink: "#20204A", inkDeep: "#0C241B", paper: "#FAF6ED", card: "#FFFFFF",
  line: "#EDE4CF", red: "#0FB27A", redDark: "#0A8F62", redSoft: "#DFF7EC",
  gold: "#FFB020", goldSoft: "#FFF3D6", teal: "#2D9CDB", tealSoft: "#E1F2FB",
  muted: "#7A7466", surface: "#23235C",
};

const TEACHER_NAME = "عبدالله أسامة";
const PLATFORM_NAME = "أكاديمية النخبة";

function LogoMark({ size = 50 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.28, background: "linear-gradient(135deg, #0FB27A, #4ADE80)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #FFB020", flexShrink: 0 }}>
      <Trophy size={Math.round(size * 0.52)} color="#FFFFFF" />
    </div>
  );
}
const SUPPORT_PHONE = "01068350551";
const SUPPORT_WA_LINK = `https://wa.me/20${SUPPORT_PHONE.slice(1)}`;
const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61596776171825";

function extractYouTubeId(url) {
  if (!url) return null;
  const patterns = [
    /youtu\.be\/([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/watch\?v=([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}
function toEmbedUrl(url) {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : url;
}

export default function StudentApp() {
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [openSubject, setOpenSubject] = useState(null);
  const [openLecture, setOpenLecture] = useState(null);
  const [unlocked, setUnlocked] = useState({});
  const [unlockedLinks, setUnlockedLinks] = useState({});
  const [unlockedProofs, setUnlockedProofs] = useState({});
  const [codeInputs, setCodeInputs] = useState({});
  const [codeErrors, setCodeErrors] = useState({});
  const [playing, setPlaying] = useState(null);
  const [query, setQuery] = useState("");

  const [entered, setEntered] = useState(false);
  const [student, setStudent] = useState(null);
  const [authMode, setAuthMode] = useState("register");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authGrade, setAuthGrade] = useState(GRADES[0]);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [progress, setProgress] = useState({});
  const [quizOpenFor, setQuizOpenFor] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [homeworkModal, setHomeworkModal] = useState(null);
  const [submissions, setSubmissions] = useState({});
  const [submitPanelOpen, setSubmitPanelOpen] = useState(null);
  const [submitNote, setSubmitNote] = useState("");
  const [submitUploading, setSubmitUploading] = useState(false);
  const [myPayments, setMyPayments] = useState([]);
  const [paymentPanelOpen, setPaymentPanelOpen] = useState(null);
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentSending, setPaymentSending] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [announcement, setAnnouncement] = useState(null);
  const [annDismissed, setAnnDismissed] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileGrade, setProfileGrade] = useState(GRADES[0]);
  const [profileNewPassword, setProfileNewPassword] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  const [teachers, setTeachers] = useState({});
  const [regTeacher, setRegTeacher] = useState("");
  const [myTeacher, setMyTeacher] = useState(null);
  const [tab, setTab] = useState("home");

  // دليل المدرسين (بيانات عامة) + اختيار مدرس من رابط الدعوة ?t=
  useEffect(() => {
    (async () => {
      try {
        const t = await dbGet(TEACHERS_KEY);
        if (t && typeof t === "object") {
          // بس المدرسين المفعّلين يظهروا للطلاب (المدرس الجديد بيستنى يدفع ويتفعل من الإدارة)
          const active = Object.fromEntries(Object.entries(t).filter(([uid, v]) => v && (v.approved === true || uid === FOUNDER_UID)));
          setTeachers(active);
          const fromLink = new URLSearchParams(window.location.search).get("t");
          if (fromLink && active[fromLink]) setRegTeacher(fromLink);
          else if (active[FOUNDER_UID]) setRegTeacher(FOUNDER_UID);
        }
      } catch (e) {}
    })();
  }, []);

  // بيحدد مدرس الطالب من الفهرس ويرجع معرّفه (مع إصلاح تلقائي لطلاب النسخة القديمة)
  const resolveScope = async (uid) => {
    let tid = null;
    try {
      tid = await dbGet(`${STUDENT_INDEX_KEY}/${uid}`);
    } catch (e) {}
    if (tid) {
      // اتأكد إن ملف الطالب موجود فعلًا تحت المدرس ده (حماية من فهرس قديم)
      setTeacherScope(tid);
      try {
        const prof = await dbGet(`${studentsKey()}/${uid}`);
        if (!prof) tid = null;
      } catch (e) {
        tid = null;
      }
    }
    if (!tid) {
      setTeacherScope(FOUNDER_UID);
      try {
        const legacy = await dbGet(`${studentsKey()}/${uid}`);
        if (legacy) {
          tid = FOUNDER_UID;
          try {
            await dbSet(`${STUDENT_INDEX_KEY}/${uid}`, FOUNDER_UID);
          } catch (e) {}
        }
      } catch (e) {}
    }
    if (tid) setTeacherScope(tid);
    return tid;
  };

  useEffect(() => {
    const unsub = onAuthChange(async (user) => {
      if (!user) {
        setStudent(null);
        return;
      }
      try {
        const tid = await resolveScope(user.uid);
        if (!tid) return;
        const profile = await dbGet(`${studentsKey()}/${user.uid}`);
        if (profile) {
          const session = { uid: user.uid, name: profile.name, phone: profile.phone, grade: profile.grade || GRADES[0], teacherId: tid };
          setStudent(session);
          setEntered(true);
          loadProgress(user.uid);
          loadUnlocked(user.uid);
          try {
            const tp = await dbGet(`${TEACHERS_KEY}/${tid}`);
            if (tp) setMyTeacher(tp);
          } catch (e) {}
        }
      } catch (e) {}
    });
    return () => unsub();
  }, []);

  const loadProgress = async (uid) => {
    try {
      const p = await dbGet(`${studentsKey()}/${uid}/progress`);
      setProgress(p && typeof p === "object" ? p : {});
    } catch (e) {
      setProgress({});
    }
  };

  const loadUnlocked = async (uid) => {
    try {
      const u = await dbGet(`${studentsKey()}/${uid}/unlocked`);
      if (u && typeof u === "object") {
        setUnlocked((prev) => ({ ...prev, ...u }));
      }
    } catch (e) {}
    try {
      const p = await dbGet(`${studentsKey()}/${uid}/unlocked_proofs`);
      if (p && typeof p === "object") {
        setUnlockedProofs((prev) => ({ ...prev, ...p }));
      }
    } catch (e) {}
  };

  const markComplete = async (lectureId) => {
    if (!student) return;
    const next = { ...progress, [lectureId]: true };
    setProgress(next);
    try {
      await dbSet(`${studentsKey()}/${student.uid}/progress/${lectureId}`, true);
    } catch (e) {}
  };

  const loadMySubmissions = async (uid, lectureIds) => {
    try {
      const mine = {};
      await Promise.all(
        (lectureIds || []).map(async (lectureId) => {
          const node = await dbGet(`${submissionsKey()}/${lectureId}/${uid}`);
          if (node) mine[lectureId] = node;
        })
      );
      setSubmissions(mine);
    } catch (e) {
      setSubmissions({});
    }
  };

  const submitHomework = async (lecture, file) => {
    if (!file || !student) return;
    setSubmitUploading(true);
    try {
      const imageData = await compressImage(file);
      const answer = {
        studentName: student.name,
        lectureTitle: lecture.title,
        imageData,
        note: submitNote.trim(),
        submittedAt: Date.now(),
      };
      await dbSet(`${submissionsKey()}/${lecture.id}/${student.uid}/answer`, answer);
      setSubmissions((prev) => ({ ...prev, [lecture.id]: { ...(prev[lecture.id] || {}), answer } }));
      setSubmitNote("");
      setSubmitPanelOpen(null);
      toast.success("اتسلّم الواجب، المعلم هيصححه قريب");
    } catch (e) {
      toast.error("الواجب متبعتش، جرب تاني");
    }
    setSubmitUploading(false);
  };

  const loadMyPayments = async (uid) => {
    try {
      const raw = await dbGet(`${paymentsKey()}/${uid}`);
      const list = raw && typeof raw === "object"
        ? Object.entries(raw).map(([requestId, node]) => ({ requestId, ...(node.request || {}), decision: node.decision || null }))
        : [];
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setMyPayments(list);
    } catch (e) {
      setMyPayments([]);
    }
  };

  const sendPaymentRequest = async (subject) => {
    if (!student) return;
    setPaymentSending(true);
    try {
      const requestId = Math.random().toString(36).slice(2, 10);
      const request = {
        studentName: student.name,
        studentPhone: student.phone,
        subjectName: subject.name,
        note: paymentNote.trim(),
        createdAt: Date.now(),
      };
      await dbSet(`${paymentsKey()}/${student.uid}/${requestId}/request`, request);
      setMyPayments((prev) => [{ requestId, ...request, decision: null }, ...prev]);
      setPaymentNote("");
      setPaymentPanelOpen(null);
      toast.success("اتبعت الطلب للمعلم");
    } catch (e) {
      toast.error("الطلب متبعتش، جرب تاني");
    }
    setPaymentSending(false);
  };

  const handleAuthSubmit = async () => {
    const name = authName.trim();
    const phone = authPhone.trim();
    const password = authPassword;
    if (authMode === "register" && !name) { setAuthError("اكتب اسمك."); return; }
    if (!phone || phone.length < 8) { setAuthError("اكتب رقم موبايل صحيح."); return; }
    if (!password || password.length < 6) { setAuthError("كلمة السر لازم 6 حروف/أرقام على الأقل."); return; }

    if (authMode === "register" && !regTeacher) { setAuthError("اختر المعلم بتاعك الأول."); return; }

    setAuthError("");
    setAuthLoading(true);
    try {
      if (authMode === "register") {
        const user = await registerStudent(phone, password);
        setTeacherScope(regTeacher);
        const record = { name, phone, grade: authGrade, createdAt: Date.now() };
        await dbSet(`${STUDENT_INDEX_KEY}/${user.uid}`, regTeacher);
        await dbSet(`${studentsKey()}/${user.uid}`, record);
        setStudent({ uid: user.uid, name, phone, grade: authGrade, teacherId: regTeacher });
        if (teachers[regTeacher]) setMyTeacher(teachers[regTeacher]);
        setEntered(true);
      } else {
        const user = await loginStudent(phone, password);
        // حسابات المعلمين والطلاب في نفس نظام الدخول: لو الحساب ده حساب معلم
        // مينفعش يدخل كطالب — نخرجه ونوجهه لصفحة المعلم
        let teacherProfile = null;
        try { teacherProfile = await dbGet(`${TEACHERS_KEY}/${user.uid}`); } catch (e) {}
        if (teacherProfile) {
          await authLogout();
          setTeacherScope(null);
          setAuthError("الحساب ده حساب معلم، مش طالب. ادخل من صفحة المعلم.");
          setAuthLoading(false);
          return;
        }
        const tid = await resolveScope(user.uid);
        const profile = tid ? await dbGet(`${studentsKey()}/${user.uid}`) : null;
        if (!tid || !profile) {
          await authLogout();
          setTeacherScope(null);
          setAuthError("الحساب ده مش مسجل كطالب. اعمل حساب طالب جديد الأول.");
          setAuthLoading(false);
          return;
        }
        setStudent({ uid: user.uid, name: profile.name || "", phone, grade: profile.grade || GRADES[0], teacherId: tid });
        if (teachers[tid]) setMyTeacher(teachers[tid]);
        setEntered(true);
      }
    } catch (e) {
      const code = e.code || "";
      if (code.includes("email-already-in-use")) setAuthError("الرقم ده مسجل قبل كده. لو ده حساب معلم ادخل من صفحة المعلم، ولو حساب طالب جرب تسجيل الدخول.");
      else if (code.includes("wrong-password") || code.includes("invalid-credential")) setAuthError("كلمة السر غلط.");
      else if (code.includes("user-not-found")) setAuthError("الرقم ده مش مسجل. سجل حساب جديد الأول.");
      else if (code.includes("weak-password")) setAuthError("كلمة السر لازم تكون 6 حروف/أرقام على الأقل.");
      else setAuthError("تعذر الاتصال بقاعدة البيانات. جرب تاني.");
    }
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    try { await authLogout(); } catch (e) {}
    setTeacherScope(null);
    setStudent(null);
    setEntered(false);
    setProgress({});
    setUnlocked({});
  };

  const openProfile = () => {
    setProfileName(student.name);
    setProfileGrade(student.grade || GRADES[0]);
    setProfileNewPassword("");
    setProfileMsg("");
    setProfileErr("");
    setProfileOpen(true);
  };

  const saveProfile = async () => {
    const name = profileName.trim();
    if (!name) { setProfileErr("اكتب اسمك."); return; }
    setProfileErr("");
    setProfileMsg("");
    setProfileSaving(true);
    try {
      await dbSet(`${studentsKey()}/${student.uid}/name`, name);
      await dbSet(`${studentsKey()}/${student.uid}/grade`, profileGrade);
      if (profileNewPassword) {
        if (profileNewPassword.length < 6) {
          setProfileErr("كلمة السر الجديدة لازم تكون 6 حروف/أرقام على الأقل.");
          setProfileSaving(false);
          return;
        }
        await changePassword(profileNewPassword);
      }
      setStudent((prev) => ({ ...prev, name, grade: profileGrade }));
      setProfileNewPassword("");
      setProfileMsg("اتحفظ بنجاح ✓");
    } catch (e) {
      if ((e.code || "").includes("requires-recent-login")) {
        setProfileErr("لتغيير كلمة السر، سجل خروج ودخول تاني الأول ثم جرب.");
      } else {
        setProfileErr("تعذر الحفظ، جرب تاني.");
      }
    }
    setProfileSaving(false);
  };

  const loadContent = async () => {
    let list = [];
    try {
      const c = await dbGet(contentKey());
      list = normalizeSubjects(c);
      setSubjects(list);
      setLoadError(false);
    } catch (e) {
      setSubjects([]);
      setLoadError(true);
    }
    setReady(true);
    return list;
  };

  const loadAnnouncement = async () => {
    try {
      const raw = await dbGet(announcementsKey());
      if (raw && typeof raw === "object") {
        const list = Object.values(raw).filter(Boolean).sort((a, b) => (b.at || 0) - (a.at || 0));
        if (list.length && Date.now() - (list[0].at || 0) < 30 * 24 * 3600 * 1000) setAnnouncement(list[0]);
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (student) {
      loadAnnouncement();
      loadContent().then((list) => {
        const myGradeLectureIds = list
          .filter((s) => !s.grade || s.grade === student.grade)
          .flatMap((s) => s.lectures.map((l) => l.id));
        loadMySubmissions(student.uid, myGradeLectureIds);
      });
      loadProgress(student.uid);
      loadUnlocked(student.uid);
      loadMyPayments(student.uid);
    }
  }, [student]);

  const persistUnlock = async (lecture, codeUsed, proof) => {
    if (!student) return;
    try {
      await dbSet(`${studentsKey()}/${student.uid}/unlocked/${lecture.id}`, true);
    } catch (e) {}
    if (proof) {
      try {
        await dbSet(`${studentsKey()}/${student.uid}/unlocked_proofs/${lecture.id}`, proof);
      } catch (e) {}
    }
    try {
      await dbSet(`${redemptionsKey()}/${lecture.id}/${student.uid}`, {
        name: student.name,
        phone: student.phone,
        code: codeUsed || "",
        at: Date.now(),
      });
    } catch (e) {}
  };

  const callUnlock = async (lectureId, code, proof) => {
    const token = await auth.currentUser?.getIdToken();
    const teacherId = student?.teacherId || teacherScope();
    const payload = { teacherId, lectureId };
    if (code) payload.code = code;
    if (proof) payload.proof = proof;
    const res = await fetch("/api/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.link) throw new Error(data.error || "failed");
    return data;
  };

  const tryUnlock = async (lecture) => {
    const input = (codeInputs[lecture.id] || "").trim();
    if (!input) return;
    try {
      const { link, proof } = await callUnlock(lecture.id, input);
      setUnlocked((prev) => ({ ...prev, [lecture.id]: true }));
      setCodeErrors((prev) => ({ ...prev, [lecture.id]: "" }));
      setUnlockedLinks((prev) => ({ ...prev, [lecture.id]: link }));
      if (proof) setUnlockedProofs((prev) => ({ ...prev, [lecture.id]: proof }));
      persistUnlock(lecture, input, proof);
      setPlaying(lecture.id);
    } catch (e) {
      // انتقال مؤقت: محاضرة لسه متشفرتش على السيرفر وبياناتها القديمة موجودة
      if (lecture.code && input === lecture.code) {
        setUnlocked((prev) => ({ ...prev, [lecture.id]: true }));
        setCodeErrors((prev) => ({ ...prev, [lecture.id]: "" }));
        persistUnlock(lecture, input);
        setPlaying(lecture.id);
      } else {
        setCodeErrors((prev) => ({ ...prev, [lecture.id]: e.message && e.message !== "failed" ? e.message : "الكود مش صح" }));
      }
    }
  };

  const playLecture = async (lecture) => {
    if (lecture.link || unlockedLinks[lecture.id]) {
      setPlaying(lecture.id);
      return;
    }
    try {
      const { link } = await callUnlock(lecture.id, null, unlockedProofs[lecture.id]);
      setUnlockedLinks((prev) => ({ ...prev, [lecture.id]: link }));
      setPlaying(lecture.id);
    } catch (e) {
      toast.error("مقدرتش أفتح الفيديو، جرب تاني");
    }
  };

  const gradeSubjectsEarly = student ? subjects.filter((s) => !s.grade || s.grade === student.grade) : subjects;
  const allLectures = gradeSubjectsEarly.flatMap((s) => s.lectures.map((l) => ({ ...l, subjectId: s.id })));
  const playingRaw = allLectures.find((l) => l.id === playing);
  const playingLecture = playingRaw ? { ...playingRaw, link: unlockedLinks[playingRaw.id] || playingRaw.link } : null;
  const completedCount = allLectures.filter((l) => progress[l.id]).length;
  const badges = [
    { icon: Sparkles, label: "أول خطوة", earned: completedCount >= 1 },
    { icon: Flame, label: "خلّص ٥ محاضرات", earned: completedCount >= 5 },
    { icon: Target, label: "نص الطريق", earned: allLectures.length > 0 && completedCount >= Math.ceil(allLectures.length / 2) },
    { icon: Trophy, label: "بطل المنصة", earned: allLectures.length > 0 && completedCount === allLectures.length },
  ];
  const nextLecture = allLectures.find((l) => !progress[l.id] && unlocked[l.id]) || allLectures.find((l) => !progress[l.id]) || null;
  const nextSubjectName = nextLecture ? (gradeSubjectsEarly.find((s) => s.id === nextLecture.subjectId)?.name || "") : "";
  const nextIsOpen = nextLecture ? !!(unlocked[nextLecture.id] || progress[nextLecture.id]) : false;
  const openCount = allLectures.filter((l) => unlocked[l.id] || progress[l.id]).length;

  const submitQuiz = async (lecture) => {
    const qs = lecture.quiz || [];
    let score = 0;
    qs.forEach((q) => {
      if (quizAnswers[q.id] === q.correct) score += 1;
    });
    setQuizResult({ score, total: qs.length });
    if (qs.length > 0 && score === qs.length) {
      import("canvas-confetti")
        .then((m) => m.default({ particleCount: 140, spread: 80, origin: { y: 0.6 }, colors: ["#D9A404", "#E8B93C", "#3BA273"], disableForReducedMotion: true }))
        .catch(() => {});
    }
    if (student) {
      const record = { name: student.name, phone: student.phone, score, total: qs.length, lectureTitle: lecture.title, submittedAt: Date.now() };
      try {
        await dbSet(`${quizResultsKey()}/${lecture.id}/${student.uid}`, record);
      } catch (e) {}
    }
  };

  const sendChatMessage = async () => {
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    const nextMessages = [...chatMessages, { role: "user", content: text }];
    setChatMessages(nextMessages);
    setChatInput("");
    setChatLoading(true);
    try {
      const token = await auth.currentUser?.getIdToken().catch(() => null);
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatMessages((prev) => [...prev, { role: "assistant", content: data.error || "حصل خطأ، جرب تاني." }]);
      } else {
        setChatMessages((prev) => [...prev, { role: "assistant", content: data.text }]);
      }
    } catch (e) {
      setChatMessages((prev) => [...prev, { role: "assistant", content: "تعذر الاتصال، جرب تاني." }]);
    }
    setChatLoading(false);
  };

  const filteredSubjects = query.trim()
    ? gradeSubjectsEarly
        .map((s) => ({ ...s, lectures: s.lectures.filter((l) => l.title.toLowerCase().includes(query.toLowerCase()) || s.name.toLowerCase().includes(query.toLowerCase())) }))
        .filter((s) => s.lectures.length > 0 || s.name.toLowerCase().includes(query.toLowerCase()))
    : gradeSubjectsEarly;

  if (!entered) {
    return (
      <div dir="rtl" style={{ minHeight: "100vh", background: COLORS.paper, fontFamily: "'Tajawal', sans-serif", display: "flex", flexDirection: "column" }}>
        <div style={{ background: "transparent", padding: "30px 20px 40px", position: "relative", overflow: "hidden", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
          <div style={{ position: "absolute", inset: 0, opacity: 0.04, backgroundImage: `repeating-linear-gradient(45deg, #0C241B 0 2px, transparent 2px 40px)` }} />
          <div style={{ position: "relative", marginBottom: 20 }}><LogoMark size={110} /></div>
          <h1 style={{ fontWeight: 900, fontSize: 30, color: COLORS.ink, marginBottom: 8, position: "relative" }}>{PLATFORM_NAME}</h1>
          <p style={{ fontSize: 13, color: COLORS.muted, maxWidth: 320, lineHeight: 1.8, marginBottom: 26, position: "relative" }}>
            محاضرات أفضل المدرسين في مكان واحد — اختر معلمك وابدأ التفوق.
          </p>
          <button
            onClick={() => setEntered(true)}
            style={{ position: "relative", padding: "14px 40px", borderRadius: 999, border: "none", background: `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, color: "#FFFFFF", fontSize: 15.5, fontWeight: 700, cursor: "pointer", boxShadow: "0 10px 22px rgba(15,178,122,0.35)" }}
          >
            ابدأ الآن
          </button>
        </div>

        <div className="flex items-center justify-center gap-3" style={{ padding: "18px 16px", background: COLORS.card, borderTop: `1px solid ${COLORS.line}` }}>
          <a href={SUPPORT_WA_LINK} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2" style={{ textDecoration: "none", background: COLORS.tealSoft, color: COLORS.ink, padding: "9px 14px", borderRadius: 999, fontSize: 12.5, fontWeight: 700 }}>
            <MessageCircle size={15} color={COLORS.teal} /> دعم واتساب
          </a>
          <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2" style={{ textDecoration: "none", background: COLORS.redSoft, color: COLORS.ink, padding: "9px 14px", borderRadius: 999, fontSize: 12.5, fontWeight: 700 }}>
            <Facebook size={15} color="#93A7CC" /> صفحتنا
          </a>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div dir="rtl" style={{ minHeight: "100vh", background: COLORS.paper, fontFamily: "'Tajawal', sans-serif" }}>
        <style>{`
          input, select, textarea { color: ${COLORS.ink}; }
          input::placeholder, textarea::placeholder { color: ${COLORS.muted}; opacity: 1; }
          select option { background: ${COLORS.card}; color: ${COLORS.ink}; }
        `}</style>
        <div style={{ background: "transparent", padding: "26px 16px 4px", position: "relative", overflow: "hidden" }}>
          <div className="flex items-center gap-3" style={{ maxWidth: 760, margin: "0 auto", position: "relative" }}>
            <LogoMark size={50} />
            <div>
              <h1 style={{ fontWeight: 900, fontSize: 24, color: COLORS.ink }}>{PLATFORM_NAME}</h1>
              <p style={{ fontSize: 12.5, color: COLORS.muted }}>كل مدرسينك في مكان واحد</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center px-6" style={{ paddingTop: 36 }}>
          <div className="w-full" style={{ maxWidth: 380 }}>
            <div style={{ background: COLORS.card, border: "1px solid rgba(255,255,255,0.9)", borderRadius: 24, padding: 22, boxShadow: "0 18px 34px rgba(101,84,30,0.14)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
              <div className="flex" style={{ marginBottom: 18, background: COLORS.paper, borderRadius: 10, padding: 4 }}>
                <button
                  onClick={() => { setAuthMode("register"); setAuthError(""); }}
                  style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700, fontFamily: "'Tajawal', sans-serif", background: authMode === "register" ? COLORS.surface : "transparent", color: authMode === "register" ? "#fff" : COLORS.muted }}
                >
                  حساب جديد
                </button>
                <button
                  onClick={() => { setAuthMode("login"); setAuthError(""); }}
                  style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700, fontFamily: "'Tajawal', sans-serif", background: authMode === "login" ? COLORS.surface : "transparent", color: authMode === "login" ? "#fff" : COLORS.muted }}
                >
                  تسجيل دخول
                </button>
              </div>

              {authMode === "register" && (
                <>
                  <label className="flex items-center gap-2" style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 6 }}><User size={13} /> الاسم</label>
                  <input value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="اسمك بالكامل" style={{ width: "100%", padding: "11px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 12, boxSizing: "border-box" }} />
                  <label className="flex items-center gap-2" style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 6 }}><Award size={13} /> اختر معلمك</label>
                  <select
                    value={regTeacher}
                    onChange={(e) => setRegTeacher(e.target.value)}
                    style={{ width: "100%", padding: "11px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 12, boxSizing: "border-box", background: COLORS.card, fontFamily: "'Tajawal', sans-serif" }}
                  >
                    <option value="">— اختر المعلم —</option>
                    {Object.entries(teachers).map(([tid, t]) => (
                      <option key={tid} value={tid}>{t.name}{t.subject ? ` — ${t.subject}` : ""}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2" style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 6 }}><BookOpen size={13} /> إنت في أنهي صف؟</label>
                  <select
                    value={authGrade}
                    onChange={(e) => setAuthGrade(e.target.value)}
                    style={{ width: "100%", padding: "11px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 12, boxSizing: "border-box", background: COLORS.card, fontFamily: "'Tajawal', sans-serif" }}
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </>
              )}
              <label className="flex items-center gap-2" style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 6 }}><Phone size={13} /> رقم الموبايل</label>
              <input value={authPhone} onChange={(e) => setAuthPhone(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAuthSubmit()} placeholder="01xxxxxxxxx" type="tel" inputMode="numeric" style={{ width: "100%", padding: "11px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 12, boxSizing: "border-box" }} />
              <label className="flex items-center gap-2" style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 6 }}><KeyRound size={13} /> كلمة السر</label>
              <input value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAuthSubmit()} placeholder="••••••" type="password" style={{ width: "100%", padding: "11px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 8, boxSizing: "border-box" }} />

              {authError && <p style={{ color: "#F26D6D", fontSize: 12.5, marginBottom: 8 }}>{authError}</p>}

              {authMode === "login" && (
                <div className="flex items-center justify-end" style={{ marginBottom: 8 }}>
                  <a
                    href={`${SUPPORT_WA_LINK}?text=${encodeURIComponent(`السلام عليكم، نسيت كلمة السر بتاعتي في أكاديمية النخبة. رقمي: ${authPhone || "..."}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: COLORS.red, fontSize: 12, textDecoration: "underline" }}
                  >
                    نسيت كلمة السر؟
                  </a>
                </div>
              )}

              <button
                onClick={handleAuthSubmit}
                disabled={authLoading}
                className="flex items-center justify-center gap-2"
                style={{ width: "100%", marginTop: 8, padding: "12px 14px", borderRadius: 999, border: "none", background: `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, color: "#FFFFFF", fontSize: 14.5, fontWeight: 700, cursor: "pointer", fontFamily: "'Tajawal', sans-serif" }}
              >
                {authLoading ? <Loader2 size={17} className="animate-spin" /> : authMode === "register" ? "إنشاء الحساب" : "دخول"}
              </button>
            </div>
            <div className="flex items-center justify-center gap-2" style={{ marginTop: 16 }}>
              <a href={SUPPORT_WA_LINK} target="_blank" rel="noopener noreferrer" style={{ color: COLORS.muted, fontSize: 11.5, textDecoration: "underline" }}>محتاج مساعدة؟ راسلنا واتساب</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div dir="rtl" style={{ minHeight: "100vh", background: COLORS.paper, fontFamily: "'Tajawal', sans-serif" }}>
        <div style={{ background: "linear-gradient(135deg, #0FB27A, #4ADE80)", padding: "26px 16px 30px" }}>
          <div style={{ maxWidth: 760, margin: "0 auto" }} className="flex items-center gap-3">
            <div className="animate-pulse" style={{ width: 50, height: 50, borderRadius: 14, background: "rgba(255,255,255,0.10)" }} />
            <div>
              <div className="animate-pulse" style={{ width: 130, height: 16, borderRadius: 6, background: "rgba(255,255,255,0.10)", marginBottom: 8 }} />
              <div className="animate-pulse" style={{ width: 90, height: 11, borderRadius: 6, background: "rgba(255,255,255,0.07)" }} />
            </div>
          </div>
        </div>
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "20px 16px" }} className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse" style={{ height: 86, borderRadius: 16, background: COLORS.card, border: `1px solid ${COLORS.line}` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" style={{ minHeight: "100vh", background: COLORS.paper, fontFamily: "'Tajawal', sans-serif" }}>
      <style>{`
        @keyframes portalOpen { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
        @keyframes tabIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .tab-enter { animation: tabIn 0.28s ease both; }
        .portal-open { animation: portalOpen 0.35s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @media (prefers-reduced-motion: reduce) { .portal-open { animation: none; } .tab-enter { animation: none; } }
        input, select, textarea { color: ${COLORS.ink}; }
        input::placeholder, textarea::placeholder { color: ${COLORS.muted}; opacity: 1; }
        select option { background: ${COLORS.card}; color: ${COLORS.ink}; }
      `}</style>
      <div style={{ background: "transparent", padding: "26px 16px 4px", position: "relative", overflow: "hidden" }}>
        <div className="flex items-center gap-3" style={{ maxWidth: 760, margin: "0 auto", position: "relative" }}>
          <LogoMark size={50} />
          <div>
            <h1 style={{ fontWeight: 900, fontSize: 24, color: COLORS.ink }}>{PLATFORM_NAME}</h1>
            <p style={{ fontSize: 12.5, color: COLORS.muted }}>مع {myTeacher?.name || "معلمك"}</p>
          </div>
          <button onClick={openProfile} className="flex items-center justify-center" style={{ marginRight: "auto", background: "rgba(255,255,255,0.65)", border: "1px solid rgba(255,255,255,0.9)", borderRadius: 12, width: 38, height: 38, color: COLORS.ink, boxShadow: "0 8px 18px rgba(101,84,30,0.12)", cursor: "pointer" }} aria-label="الملف الشخصي">
            <Settings size={15} />
          </button>
          <button onClick={() => requestNotificationPermission(student.grade)} className="flex items-center justify-center" style={{ background: "rgba(255,255,255,0.65)", border: "1px solid rgba(255,255,255,0.9)", borderRadius: 12, width: 38, height: 38, color: COLORS.ink, boxShadow: "0 8px 18px rgba(101,84,30,0.12)", cursor: "pointer" }} aria-label="فعّل الإشعارات">
            <Bell size={15} />
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 760, margin: "0 auto", padding: "20px 16px 110px" }}>
        {announcement && !annDismissed && (
          <div className="flex items-center gap-2" style={{ background: COLORS.goldSoft, border: `1px solid ${COLORS.gold}`, borderRadius: 12, padding: "11px 14px", marginBottom: 14 }}>
            <Megaphone size={16} color={COLORS.gold} style={{ flexShrink: 0 }} />
            <p style={{ fontSize: 13, color: COLORS.ink, flex: 1, lineHeight: 1.7 }}>{announcement.text}</p>
            <button onClick={() => setAnnDismissed(true)} style={{ background: "none", border: "none", cursor: "pointer", flexShrink: 0 }} aria-label="قفل الإعلان"><X size={14} color={COLORS.muted} /></button>
          </div>
        )}
        {tab === "home" && (
          <div className="tab-enter">
            <p style={{ fontSize: 20, fontWeight: 900, color: COLORS.ink, marginBottom: 4 }}>أهلاً يا {student.name} 👋</p>
            <p style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 16 }}>{student.grade} · مع {myTeacher?.name || "معلمك"}</p>

            {allLectures.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700, padding: "6px 12px", borderRadius: 999, background: COLORS.goldSoft, color: "#92600A" }}>
                  <Unlock size={12} /> {openCount > 0 ? `${openCount} محاضرة مفتوحة لك` : "لسه مفيش محاضرات مفتوحة"}
                </span>
              </div>
            )}

            <div style={{ background: "#23235C", borderRadius: 24, padding: 22, marginBottom: 16, boxShadow: "0 18px 34px rgba(35,35,92,0.28)" }}>
              {nextLecture ? (
                <>
                  <div style={{ fontSize: 12, fontWeight: 800, color: COLORS.gold, marginBottom: 8 }}>{completedCount === 0 ? "ابدأ أول محاضرة" : "أكمل من حيث وقفت"}</div>
                  <p style={{ fontSize: 21, fontWeight: 900, color: "#FFFFFF", marginBottom: 4, lineHeight: 1.5 }}>{nextLecture.title}</p>
                  <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.72)", marginBottom: 16 }}>{nextSubjectName}</p>
                  {nextIsOpen ? (
                    <button onClick={() => playLecture(nextLecture)} className="flex items-center gap-1" style={{ border: "none", borderRadius: 999, padding: "10px 20px", color: "#23235C", fontSize: 13.5, fontWeight: 800, cursor: "pointer", background: "#FFFFFF" }}>
                      <Play size={14} fill="#23235C" /> شغّل المحاضرة
                    </button>
                  ) : (
                    <button onClick={() => { setTab("lectures"); setOpenSubject(nextLecture.subjectId); setOpenLecture(nextLecture.id); }} style={{ border: `1.5px solid ${COLORS.gold}`, borderRadius: 999, padding: "10px 20px", color: COLORS.gold, fontSize: 13.5, fontWeight: 800, cursor: "pointer", background: "transparent" }}>
                      افتحها من محاضراتي
                    </button>
                  )}
                </>
              ) : (
                <>
                  <div style={{ fontSize: 12, fontWeight: 800, color: COLORS.gold, marginBottom: 8 }}>ابدأ أول محاضرة</div>
                  <p style={{ fontSize: 21, fontWeight: 900, color: "#FFFFFF", marginBottom: 4, lineHeight: 1.5 }}>محاضراتك في انتظارك</p>
                  <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.72)" }}>لسه مفيش محاضرات لصفك</p>
                </>
              )}
            </div>

            {allLectures.length > 0 && (
              <div className="flex items-center gap-3" style={{ marginBottom: 4 }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 12.5, color: COLORS.muted, marginBottom: 6 }}>خلصت {completedCount} من {allLectures.length} محاضرة متاحة</p>
                  <div className="flex items-center gap-2">
                    <div style={{ flex: 1, height: 8, borderRadius: 999, background: "#F1E7CB", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${(completedCount / allLectures.length) * 100}%`, background: COLORS.gold, borderRadius: 999, transition: "width 0.4s" }} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 800, color: COLORS.ink }}>{Math.round((completedCount / allLectures.length) * 100)}٪</span>
                  </div>
                </div>
                <span className="flex items-center gap-1" style={{ fontSize: 11.5, fontWeight: 700, padding: "8px 12px", borderRadius: 999, background: COLORS.card, border: `1px solid ${COLORS.line}`, color: COLORS.ink, flexShrink: 0 }}>
                  <Trophy size={13} color={COLORS.gold} /> {badges.filter((b) => b.earned).length} شارات
                </span>
              </div>
            )}

            {allLectures.length > 0 && (
              <div className="flex items-center gap-2" style={{ flexWrap: "wrap", marginBottom: 4 }}>
                {badges.map((b) => {
                  const BIcon = b.icon;
                  return (
                    <span key={b.label} className="flex items-center gap-1" style={{ fontSize: 10.5, fontWeight: 700, padding: "4px 9px", borderRadius: 999, background: b.earned ? COLORS.gold : COLORS.card, color: b.earned ? "#131316" : COLORS.muted, border: `1px solid ${b.earned ? COLORS.gold : COLORS.line}` }}>
                      <BIcon size={11} /> {b.label}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between" style={{ margin: "18px 0 10px" }}>
              <span style={{ fontSize: 16, fontWeight: 900, color: COLORS.ink }}>موادك</span>
              <button onClick={() => setTab("lectures")} style={{ fontSize: 12, color: COLORS.gold, background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>كل المحاضرات</button>
            </div>
            {gradeSubjectsEarly.length === 0 ? (
              <p style={{ fontSize: 13.5, color: COLORS.muted, padding: "6px 2px" }}>لسه مفيش مواد متاحة لصفك.</p>
            ) : (
              <div className="flex flex-col" style={{ gap: 10 }}>
                {gradeSubjectsEarly.map((s) => {
                  const done = s.lectures.filter((l) => progress[l.id]).length;
                  const pct = s.lectures.length ? Math.round((done / s.lectures.length) * 100) : 0;
                  return (
                    <button key={s.id} onClick={() => { setTab("lectures"); setOpenSubject(s.id); }} className="w-full" style={{ textAlign: "right", background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 18, padding: "13px 15px", cursor: "pointer", fontFamily: "'Tajawal', sans-serif" }}>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: 13, background: COLORS.goldSoft, flexShrink: 0 }}>
                          {s.icon ? <span style={{ fontSize: 19 }}>{s.icon}</span> : <BookOpen size={18} color="#B97F0E" />}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 800, color: COLORS.ink, fontSize: 14.5 }}>{s.name}</div>
                          <div style={{ fontSize: 11.5, color: COLORS.muted }}>{s.lectures.length} محاضرة{done > 0 ? ` · خلّصت ${done}` : ""}</div>
                        </div>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: pct === 100 ? COLORS.teal : "#B97F0E" }}>{pct}٪</span>
                      </div>
                      <div style={{ height: 5, borderRadius: 999, background: "#F1E7CB", overflow: "hidden", marginTop: 10 }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? COLORS.teal : COLORS.gold, borderRadius: 999, transition: "width 0.3s" }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between" style={{ margin: "20px 0 10px" }}>
              <span style={{ fontSize: 16, fontWeight: 900, color: COLORS.ink }}>إيه اللي فاتني</span>
              <button onClick={() => setTab("lectures")} style={{ fontSize: 12, color: COLORS.gold, background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>شوف الكل</button>
            </div>
            {(() => {
              const missed = allLectures.filter((l) => !progress[l.id] && (!nextLecture || l.id !== nextLecture.id)).slice(0, 3);
              if (missed.length === 0) return <p style={{ fontSize: 13.5, color: COLORS.muted, padding: "6px 2px" }}>مفيش حاجة فاتتك 🎉</p>;
              return (
                <div className="flex flex-col" style={{ gap: 10 }}>
                  {missed.map((l) => (
                    <button key={l.id} onClick={() => { setTab("lectures"); setOpenSubject(l.subjectId); setOpenLecture(l.id); }} className="w-full flex items-center gap-3" style={{ textAlign: "right", background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 18, padding: "13px 15px", cursor: "pointer", fontFamily: "'Tajawal', sans-serif" }}>
                      <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: 13, background: COLORS.goldSoft, flexShrink: 0 }}>
                        <Play size={17} color="#B97F0E" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, color: COLORS.ink, fontSize: 14 }}>{l.title}</div>
                        <div style={{ fontSize: 11.5, color: COLORS.muted }}>{(gradeSubjectsEarly.find((sm) => sm.id === l.subjectId) || {}).name || ""}</div>
                      </div>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: "4px 9px", borderRadius: 999, background: COLORS.goldSoft, color: "#92600A", flexShrink: 0 }}>لسه مخلصتهاش</span>
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {tab === "lectures" && (
          <div className="tab-enter">
        <div className="flex items-center justify-end" style={{ marginBottom: 12 }}>
          <button onClick={loadContent} style={{ fontSize: 11.5, color: COLORS.muted, background: "none", border: "none", cursor: "pointer" }}>تحديث</button>
        </div>

        {subjects.length > 0 && (
          <div style={{ position: "relative", marginBottom: 18 }}>
            <Search size={16} color={COLORS.muted} style={{ position: "absolute", right: 14, top: 14 }} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="دور على مادة أو محاضرة..." style={{ width: "100%", padding: "12px 40px 12px 14px", borderRadius: 12, border: `1px solid ${COLORS.line}`, fontSize: 14, background: COLORS.card, boxSizing: "border-box" }} />
          </div>
        )}

        {subjects.length === 0 && !loadError && (
          <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "38px 20px", color: COLORS.muted }}>
            <Sparkles size={28} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
            <p style={{ fontSize: 14 }}>لسه مفيش مواد مضافة.</p>
          </div>
        )}

        {subjects.length === 0 && loadError && (
          <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "38px 20px", color: COLORS.muted }}>
            <p style={{ fontSize: 14, marginBottom: 14 }}>حصلت مشكلة في الاتصال والمحاضرات محمّلتش.</p>
            <button onClick={loadContent} style={{ padding: "10px 22px", borderRadius: 10, border: "none", background: COLORS.surface, color: "#fff", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>حاول تاني</button>
          </div>
        )}

        <div className="flex flex-col" style={{ gap: 14 }}>
          {filteredSubjects.map((s) => {
            const isOpen = openSubject === s.id || !!query.trim();
            const doneInSubject = s.lectures.filter((l) => progress[l.id]).length;
            return (
              <div key={s.id} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 22, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", boxShadow: "0 14px 28px rgba(101,84,30,0.10)", overflow: "hidden", borderRight: `4px solid ${COLORS.red}` }}>
                <button onClick={() => setOpenSubject(isOpen && !query.trim() ? null : s.id)} className="pressable flex items-center justify-between w-full" aria-expanded={isOpen} style={{ padding: "16px 18px", background: "transparent", border: "none", cursor: "pointer", textAlign: "right" }}>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center" style={{ width: 42, height: 42, borderRadius: 12, background: COLORS.redSoft }}>
                      {s.icon ? <span style={{ fontSize: 20 }}>{s.icon}</span> : <BookOpen size={19} color={COLORS.red} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, color: COLORS.ink, fontSize: 16 }}>{s.name}</div>
                      <div className="flex items-center gap-1" style={{ fontSize: 12, color: COLORS.muted }}><Video size={12} /> {s.lectures.length} محاضرة{doneInSubject > 0 ? ` · خلّصت ${doneInSubject}` : ""}</div>
                      {s.lectures.length > 0 && (
                        <div style={{ height: 5, borderRadius: 999, background: COLORS.paper, overflow: "hidden", marginTop: 6, width: 150 }}>
                          <div style={{ height: "100%", width: `${(doneInSubject / s.lectures.length) * 100}%`, background: COLORS.teal, borderRadius: 999, transition: "width 0.3s" }} />
                        </div>
                      )}
                    </div>
                  </div>
                  <ChevronDown size={18} color={COLORS.muted} style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }} />
                </button>

                <div className={"accordion" + (isOpen ? " open" : "")}>
                  <div className="accordion-inner">
                  <div style={{ padding: "0 18px 18px" }}>
                    {s.lectures.length === 0 ? (
                      <p style={{ fontSize: 13, color: COLORS.muted, padding: "6px 2px" }}>لسه مفيش محاضرات في المادة دي.</p>
                    ) : (
                      <div className="flex flex-col" style={{ gap: 9 }}>
                        {s.lectures.map((l, li) => {
                          const isUnlocked = unlocked[l.id] || !!progress[l.id];
                          const isDone = !!progress[l.id];
                          const hasQuiz = (l.quiz || []).length > 0;
                          const isOpen = openLecture === l.id;
                          const sectionRow = { display: "flex", alignItems: "center", gap: 10, width: "100%", background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 10, padding: "10px 12px", textAlign: "right", boxSizing: "border-box" };
                          return (
                            <div key={l.id} className="card-in" style={{ background: "rgba(255,255,255,0.78)", border: `1px solid ${COLORS.line}`, borderRadius: 18, overflow: "hidden", animationDelay: `${Math.min(li * 45, 225)}ms` }}>
                              <button onClick={() => setOpenLecture(isOpen ? null : l.id)} className="pressable flex items-center justify-between w-full" aria-expanded={isOpen} style={{ padding: "12px 14px", background: "transparent", border: "none", cursor: "pointer", textAlign: "right" }}>
                                <div className="flex items-center gap-2">
                                  <div className="flex items-center justify-center" style={{ width: 32, height: 32, borderRadius: 9, background: isDone ? COLORS.tealSoft : isUnlocked ? COLORS.redSoft : COLORS.redSoft, flexShrink: 0 }}>
                                    {isDone ? <CheckCircle2 size={15} color={COLORS.teal} /> : isUnlocked ? <Unlock size={15} color={COLORS.red} /> : <Lock size={15} color={COLORS.red} />}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.ink }}>{l.title}</div>
                                    <div style={{ fontSize: 11.5, color: COLORS.muted, marginTop: 1 }}>
                                      {isDone ? "خلّصتها" : isUnlocked ? "مفتوحة" : "مقفولة"}
                                      {hasQuiz ? " · فيها امتحان" : ""}
                                      {l.homework ? " · فيها واجب" : ""}
                                    </div>
                                  </div>
                                </div>
                                <ChevronDown size={17} color={COLORS.muted} style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s", flexShrink: 0 }} />
                              </button>
                              <div className={"accordion" + (isOpen ? " open" : "")}>
                                <div className="accordion-inner">
                              {!isUnlocked && (
                                <div style={{ padding: "0 14px 14px" }}>
                                  <div className="flex gap-2">
                                    <input value={codeInputs[l.id] || ""} onChange={(e) => setCodeInputs((prev) => ({ ...prev, [l.id]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && tryUnlock(l)} placeholder="اكتب كود المحاضرة" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} style={{ flex: 1, padding: "9px 11px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 13.5, boxSizing: "border-box", background: COLORS.card }} />
                                    <button onClick={() => tryUnlock(l)} className="pressable" style={{ padding: "9px 16px", borderRadius: 9, border: "none", background: COLORS.surface, color: "#fff", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>فتح</button>
                                  </div>
                                  {codeErrors[l.id] && <p style={{ color: "#F26D6D", fontSize: 12, marginTop: 6 }}>{codeErrors[l.id]}</p>}
                                  {(() => {
                                    const myRequest = myPayments.find((p) => p.subjectName === s.name);
                                    if (myRequest && myRequest.decision?.status !== "rejected") {
                                      return (
                                        <div className="flex items-center gap-1" style={{ marginTop: 8, fontSize: 11.5, color: myRequest.decision ? (myRequest.decision.status === "approved" ? COLORS.teal : COLORS.red) : COLORS.gold }}>
                                          <Wallet size={12} />
                                          {myRequest.decision ? (myRequest.decision.status === "approved" ? "اتوافق على طلبك، استنى الكود" : "الطلب اترفض") : "طلبك عند المعلم، استنى"}
                                        </div>
                                      );
                                    }
                                    return paymentPanelOpen === s.id ? (
                                      <div style={{ marginTop: 8, background: COLORS.paper, borderRadius: 9, padding: 10, border: `1px dashed ${COLORS.line}` }}>
                                        <input value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} placeholder="ملاحظة (زي: حولت فودافون كاش)" style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 12, marginBottom: 8, boxSizing: "border-box", background: COLORS.card }} />
                                        <button onClick={() => sendPaymentRequest(s)} disabled={paymentSending} className="flex items-center justify-center gap-1 w-full" style={{ padding: "8px", borderRadius: 8, border: "none", background: COLORS.gold, color: "#131316", fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}>
                                          {paymentSending ? <Loader2 size={13} className="animate-spin" /> : "ابعت الطلب"}
                                        </button>
                                      </div>
                                    ) : (
                                      <button onClick={() => { setPaymentPanelOpen(s.id); setPaymentNote(""); }} className="flex items-center gap-1" style={{ marginTop: 8, background: "none", border: "none", color: COLORS.gold, fontSize: 11.5, cursor: "pointer", textDecoration: "underline" }}>
                                        <Wallet size={12} /> ملكش كود؟ اطلب فتحها
                                      </button>
                                    );
                                  })()}
                                </div>
                              )}
                              {isUnlocked && (
                                <div className="flex flex-col" style={{ padding: "0 12px 12px", gap: 8 }}>
                                  <button onClick={() => playLecture(l)} className="pressable" style={{ ...sectionRow, cursor: "pointer" }}>
                                    <span className="flex items-center justify-center" style={{ width: 34, height: 34, borderRadius: 9, background: COLORS.redSoft, flexShrink: 0 }}><Play size={15} color={COLORS.red} fill={COLORS.red} /></span>
                                    <span style={{ flex: 1 }}>
                                      <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: COLORS.ink }}>الشرح</span>
                                      <span style={{ display: "block", fontSize: 11.5, color: COLORS.muted }}>شاهد فيديو المحاضرة</span>
                                    </span>
                                    <ChevronLeft size={16} color={COLORS.muted} />
                                  </button>
                                  <button onClick={() => markComplete(l.id)} className="pressable flex items-center justify-center gap-1" style={{ background: isDone ? COLORS.tealSoft : COLORS.card, border: `1px solid ${isDone ? COLORS.teal : COLORS.line}`, borderRadius: 8, padding: "10px 12px", fontSize: 11.5, cursor: "pointer", color: isDone ? COLORS.teal : COLORS.muted }}>
                                    {isDone ? <CheckCircle2 size={13} /> : <Circle size={13} />} {isDone ? "خلصتها" : "علّمها خلصت"}
                                  </button>
                                  {l.homework ? (
                                    <button onClick={() => setHomeworkModal(l.homework)} className="pressable" style={{ ...sectionRow, cursor: "pointer" }}>
                                      <img src={l.homework} alt="الواجب" style={{ width: 34, height: 34, objectFit: "cover", borderRadius: 9, flexShrink: 0 }} />
                                      <span style={{ flex: 1 }}>
                                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: COLORS.ink }}>الواجب</span>
                                        <span style={{ display: "block", fontSize: 11.5, color: COLORS.muted }}>شوف واجب المحاضرة</span>
                                      </span>
                                      <ChevronLeft size={16} color={COLORS.muted} />
                                    </button>
                                  ) : (
                                    <div style={sectionRow}>
                                      <span className="flex items-center justify-center" style={{ width: 34, height: 34, borderRadius: 9, background: COLORS.paper, flexShrink: 0 }}><FileCheck size={15} color={COLORS.muted} /></span>
                                      <span style={{ flex: 1 }}>
                                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: COLORS.muted }}>الواجب</span>
                                        <span style={{ display: "block", fontSize: 11.5, color: COLORS.muted }}>لسه مفيش واجب للمحاضرة دي</span>
                                      </span>
                                    </div>
                                  )}
                                  {submissions[l.id]?.grading ? (
                                    <div className="flex items-center gap-1" style={{ background: COLORS.tealSoft, border: `1px solid ${COLORS.teal}`, borderRadius: 8, padding: "10px 12px", fontSize: 11.5, color: COLORS.teal }}>
                                      <FileCheck size={13} /> الواجب اتصحح{submissions[l.id].grading.score ? `: ${submissions[l.id].grading.score}` : ""}
                                    </div>
                                  ) : submissions[l.id]?.answer ? (
                                    <div className="flex items-center gap-1" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: "10px 12px", fontSize: 11.5, color: COLORS.muted }}>
                                      <FileCheck size={13} /> سلّمت الواجب
                                    </div>
                                  ) : (
                                    <button onClick={() => { setSubmitPanelOpen(submitPanelOpen === l.id ? null : l.id); setSubmitNote(""); }} className="pressable" style={{ ...sectionRow, cursor: "pointer" }}>
                                      <span className="flex items-center justify-center" style={{ width: 34, height: 34, borderRadius: 9, background: COLORS.goldSoft, flexShrink: 0 }}><Upload size={15} color={COLORS.gold} /></span>
                                      <span style={{ flex: 1 }}>
                                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: COLORS.ink }}>تسليم الواجب</span>
                                        <span style={{ display: "block", fontSize: 11.5, color: COLORS.muted }}>صوّر واجبك وارفعه</span>
                                      </span>
                                      <ChevronLeft size={16} color={COLORS.muted} />
                                    </button>
                                  )}
                                  {submitPanelOpen === l.id && (
                                    <div style={{ background: COLORS.paper, borderRadius: 9, padding: 12, border: `1px dashed ${COLORS.line}` }}>
                                      <input value={submitNote} onChange={(e) => setSubmitNote(e.target.value)} placeholder="ملاحظة (اختياري)" style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 12.5, marginBottom: 8, boxSizing: "border-box", background: COLORS.card }} />
                                      <label className="flex items-center justify-center gap-2 w-full" style={{ padding: "12px", borderRadius: 8, border: `1.5px dashed ${COLORS.line}`, background: COLORS.card, cursor: "pointer", fontSize: 12.5, color: COLORS.muted }}>
                                        {submitUploading ? <Loader2 size={15} className="animate-spin" /> : (<><Upload size={14} /> اختار صورة الواجب</>)}
                                        <input type="file" accept="image/*" hidden onChange={(e) => { submitHomework(l, e.target.files[0]); e.target.value = ""; }} />
                                      </label>
                                      <button onClick={() => setSubmitPanelOpen(null)} style={{ marginTop: 8, width: "100%", background: "none", border: "none", color: COLORS.muted, fontSize: 11.5, cursor: "pointer" }}>إلغاء</button>
                                    </div>
                                  )}
                                  {hasQuiz ? (
                                    <button onClick={() => { setQuizOpenFor(l.id); setQuizAnswers({}); setQuizResult(null); }} className="pressable" style={{ ...sectionRow, cursor: "pointer" }}>
                                      <span className="flex items-center justify-center" style={{ width: 34, height: 34, borderRadius: 9, background: COLORS.tealSoft, flexShrink: 0 }}><ClipboardCheck size={15} color={COLORS.teal} /></span>
                                      <span style={{ flex: 1 }}>
                                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: COLORS.ink }}>الامتحان</span>
                                        <span style={{ display: "block", fontSize: 11.5, color: COLORS.muted }}>{(l.quiz || []).length} سؤال — اختبر نفسك</span>
                                      </span>
                                      <ChevronLeft size={16} color={COLORS.muted} />
                                    </button>
                                  ) : (
                                    <div style={sectionRow}>
                                      <span className="flex items-center justify-center" style={{ width: 34, height: 34, borderRadius: 9, background: COLORS.paper, flexShrink: 0 }}><ClipboardCheck size={15} color={COLORS.muted} /></span>
                                      <span style={{ flex: 1 }}>
                                        <span style={{ display: "block", fontSize: 13.5, fontWeight: 800, color: COLORS.muted }}>الامتحان</span>
                                        <span style={{ display: "block", fontSize: 11.5, color: COLORS.muted }}>لسه مفيش امتحان للمحاضرة دي</span>
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
          </div>
        )}

        {tab === "results" && (
          <div className="tab-enter">
            <p style={{ fontSize: 17, fontWeight: 800, color: COLORS.ink, marginBottom: 16 }}>نتائجي</p>

            <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 22, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", boxShadow: "0 14px 28px rgba(101,84,30,0.10)", padding: 16, marginBottom: 14 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: COLORS.ink }}>تقدّمك العام</span>
                <span style={{ fontSize: 12.5, color: COLORS.gold, fontWeight: 800 }}>{allLectures.length ? Math.round((completedCount / allLectures.length) * 100) : 0}٪</span>
              </div>
              <div style={{ height: 8, borderRadius: 999, background: COLORS.paper, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${allLectures.length ? (completedCount / allLectures.length) * 100 : 0}%`, background: `linear-gradient(90deg, ${COLORS.redDark}, ${COLORS.gold})`, borderRadius: 999, transition: "width 0.4s" }} />
              </div>
              <p style={{ fontSize: 12, color: COLORS.muted, marginTop: 10 }}>خلّصت {completedCount} من {allLectures.length} محاضرة</p>
            </div>

            <p style={{ fontSize: 14, fontWeight: 800, color: COLORS.ink, margin: "18px 0 10px" }}>شاراتي</p>
            <div className="grid grid-cols-2" style={{ gap: 10 }}>
              {badges.map((b) => {
                const BIcon = b.icon;
                return (
                  <div key={b.label} style={{ background: COLORS.card, border: `1px solid ${b.earned ? COLORS.gold : COLORS.line}`, borderRadius: 14, padding: "14px 12px", textAlign: "center" }}>
                    <div className="flex items-center justify-center" style={{ width: 44, height: 44, borderRadius: "50%", background: b.earned ? COLORS.gold : COLORS.paper, margin: "0 auto 8px" }}>
                      <BIcon size={20} color={b.earned ? "#131316" : COLORS.muted} />
                    </div>
                    <p style={{ fontSize: 12.5, fontWeight: 800, color: b.earned ? COLORS.ink : COLORS.muted }}>{b.label}</p>
                    <p style={{ fontSize: 11, color: b.earned ? COLORS.teal : COLORS.muted, marginTop: 2 }}>{b.earned ? "حصلت عليها ✓" : "لسه مجبتهاش"}</p>
                  </div>
                );
              })}
            </div>

            <p style={{ fontSize: 14, fontWeight: 800, color: COLORS.ink, margin: "18px 0 10px" }}>تقدّم المواد</p>
            {gradeSubjectsEarly.length === 0 ? (
              <p style={{ fontSize: 13, color: COLORS.muted }}>لسه مفيش مواد مضافة.</p>
            ) : (
              <div className="flex flex-col" style={{ gap: 10 }}>
                {gradeSubjectsEarly.map((s) => {
                  const done = s.lectures.filter((l) => progress[l.id]).length;
                  const pct = s.lectures.length ? Math.round((done / s.lectures.length) * 100) : 0;
                  return (
                    <div key={s.id} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 14, padding: "12px 15px" }}>
                      <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                        <span style={{ fontSize: 13.5, fontWeight: 800, color: COLORS.ink }}>{s.name}</span>
                        <span style={{ fontSize: 12, color: COLORS.muted }}>{done} من {s.lectures.length} · {pct}٪</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 999, background: COLORS.paper, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? COLORS.teal : COLORS.gold, borderRadius: 999 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p style={{ fontSize: 14, fontWeight: 800, color: COLORS.ink, margin: "18px 0 10px" }}>واجباتي</p>
            {Object.entries(submissions).filter(([, sub]) => sub && (sub.answer || sub.grading)).length === 0 ? (
              <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 14, padding: "24px 16px", color: COLORS.muted }}>
                <p style={{ fontSize: 13 }}>لسه مسلّمتش واجبات — أول واجب تسلّمه هيظهر هنا.</p>
              </div>
            ) : (
              <div className="flex flex-col" style={{ gap: 8 }}>
                {Object.entries(submissions).filter(([, sub]) => sub && (sub.answer || sub.grading)).map(([lecId, sub]) => {
                  const lec = allLectures.find((l) => l.id === lecId);
                  return (
                    <div key={lecId} className="flex items-center justify-between" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: "11px 14px" }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>{lec ? lec.title : "محاضرة"}</span>
                      {sub.grading ? (
                        <span className="flex items-center gap-1" style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.teal }}><FileCheck size={13} /> اتصحح{sub.grading.score ? `: ${sub.grading.score}` : ""}</span>
                      ) : (
                        <span style={{ fontSize: 11.5, color: COLORS.muted }}>مستني التصحيح</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}


        {tab === "account" && (
          <div className="tab-enter">
            <p style={{ fontSize: 17, fontWeight: 800, color: COLORS.ink, marginBottom: 16 }}>حسابي</p>

            <div className="flex items-center gap-3" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 22, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", boxShadow: "0 14px 28px rgba(101,84,30,0.10)", padding: 16, marginBottom: 14 }}>
              <div className="flex items-center justify-center" style={{ width: 54, height: 54, borderRadius: "50%", background: COLORS.goldSoft, border: `2px solid ${COLORS.gold}`, fontSize: 22, fontWeight: 900, color: COLORS.gold, flexShrink: 0 }}>
                {(student.name || "ط").trim().charAt(0)}
              </div>
              <div>
                <p style={{ fontSize: 15.5, fontWeight: 800, color: COLORS.ink }}>{student.name}</p>
                <p style={{ fontSize: 12, color: COLORS.muted }}>{student.grade} · {student.phone}</p>
                <p style={{ fontSize: 12, color: COLORS.muted }}>مع {myTeacher?.name || "معلمك"}</p>
              </div>
            </div>

            <div className="flex flex-col" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 22, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", boxShadow: "0 14px 28px rgba(101,84,30,0.10)", overflow: "hidden" }}>
              <button onClick={openProfile} className="flex items-center gap-3 w-full" style={{ padding: "15px 16px", background: "none", border: "none", borderBottom: `1px solid ${COLORS.line}`, cursor: "pointer", textAlign: "right", fontFamily: "'Tajawal', sans-serif" }}>
                <Settings size={17} color={COLORS.gold} /> <span style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>تعديل الملف الشخصي</span>
              </button>
              <button onClick={() => requestNotificationPermission(student.grade)} className="flex items-center gap-3 w-full" style={{ padding: "15px 16px", background: "none", border: "none", borderBottom: `1px solid ${COLORS.line}`, cursor: "pointer", textAlign: "right", fontFamily: "'Tajawal', sans-serif" }}>
                <Bell size={17} color={COLORS.gold} /> <span style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>تفعيل الإشعارات</span>
              </button>
              <a href={SUPPORT_WA_LINK} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 w-full" style={{ padding: "15px 16px", borderBottom: `1px solid ${COLORS.line}`, textDecoration: "none" }}>
                <MessageCircle size={17} color={COLORS.teal} /> <span style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>دعم واتساب</span>
              </a>
              <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 w-full" style={{ padding: "15px 16px", borderBottom: `1px solid ${COLORS.line}`, textDecoration: "none" }}>
                <Facebook size={17} color="#93A7CC" /> <span style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>صفحتنا على فيسبوك</span>
              </a>
              <button onClick={() => setPrivacyOpen(true)} className="flex items-center gap-3 w-full" style={{ padding: "15px 16px", background: "none", border: "none", borderBottom: `1px solid ${COLORS.line}`, cursor: "pointer", textAlign: "right", fontFamily: "'Tajawal', sans-serif" }}>
                <FileCheck size={17} color={COLORS.gold} /> <span style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>سياسة الخصوصية</span>
              </button>
              <button onClick={handleLogout} className="flex items-center gap-3 w-full" style={{ padding: "15px 16px", background: "none", border: "none", cursor: "pointer", textAlign: "right", fontFamily: "'Tajawal', sans-serif" }}>
                <LogOut size={17} color="#F26D6D" /> <span style={{ fontSize: 13.5, fontWeight: 700, color: "#F26D6D" }}>تسجيل الخروج</span>
              </button>
            </div>

            <p className="text-center" style={{ fontSize: 11.5, color: COLORS.muted, marginTop: 18 }}>{PLATFORM_NAME} · كل مدرسينك في مكان واحد</p>
          </div>
        )}
      </div>

      {playingLecture && (
        <div className="portal-open" style={{ position: "fixed", inset: 0, background: "#000", zIndex: 50, display: "flex", flexDirection: "column" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <iframe src={toEmbedUrl(playingLecture.link)} title={playingLecture.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen style={{ width: "100%", height: "100%", border: "none" }} />
            <button
              onClick={() => setPlaying(null)}
              className="flex items-center justify-center"
              style={{ position: "absolute", top: 14, left: 14, width: 40, height: 40, borderRadius: "50%", background: "rgba(0,0,0,0.55)", border: "1px solid rgba(255,255,255,0.25)", cursor: "pointer" }}
              aria-label="قفل"
            >
              <X size={18} color="#fff" />
            </button>
          </div>
        </div>
      )}
      {quizOpenFor && (() => {
        const lecture = allLectures.find((l) => l.id === quizOpenFor);
        if (!lecture) return null;
        const qs = lecture.quiz || [];
        return (
          <div style={{ position: "fixed", inset: 0, background: "rgba(14,21,32,0.82)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 55 }} onClick={() => setQuizOpenFor(null)}>
            <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 480, maxHeight: "85vh", overflowY: "auto", background: COLORS.card, borderRadius: 16, padding: 20 }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
                <div className="flex items-center gap-2">
                  <Award size={18} color={COLORS.gold} />
                  <span style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink }}>اختبار: {lecture.title}</span>
                </div>
                <button onClick={() => setQuizOpenFor(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} color={COLORS.ink} /></button>
              </div>

              {quizResult ? (
                <div className="text-center" style={{ padding: "20px 0" }}>
                  <Award size={40} color={COLORS.gold} style={{ margin: "0 auto 12px" }} />
                  <p style={{ fontSize: 18, fontWeight: 800, color: COLORS.ink, marginBottom: 6 }}>نتيجتك: {quizResult.score} من {quizResult.total}</p>
                  <p style={{ fontSize: 13, color: COLORS.muted }}>
                    {quizResult.score === quizResult.total ? "ممتاز! إجابات كلها صح 🎉" : "جرب راجع المحاضرة تاني وحاول مرة تانية"}
                  </p>
                  <button onClick={() => setQuizOpenFor(null)} style={{ marginTop: 16, padding: "10px 20px", borderRadius: 999, border: "none", background: COLORS.surface, color: "#fff", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>تمام</button>
                </div>
              ) : (
                <>
                  {qs.map((q, qi) => (
                    <div key={q.id} style={{ marginBottom: 16 }}>
                      <p style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink, marginBottom: 8 }}>{qi + 1}. {q.q}</p>
                      <div className="flex flex-col" style={{ gap: 6 }}>
                        {q.options.map((opt, oi) => (
                          <button
                            key={oi}
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                            className="flex items-center gap-2"
                            style={{ textAlign: "right", padding: "9px 11px", borderRadius: 8, border: `1.5px solid ${quizAnswers[q.id] === oi ? COLORS.teal : COLORS.line}`, background: quizAnswers[q.id] === oi ? COLORS.tealSoft : COLORS.paper, color: COLORS.ink, cursor: "pointer", fontSize: 13 }}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => submitQuiz(lecture)}
                    disabled={Object.keys(quizAnswers).length < qs.length}
                    className="flex items-center justify-center gap-2 w-full"
                    style={{ padding: "12px", borderRadius: 999, border: "none", background: Object.keys(quizAnswers).length < qs.length ? COLORS.line : `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, color: "#FFFFFF", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                  >
                    تسليم الإجابات
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {profileOpen && (
        <div className="portal-open" style={{ position: "fixed", inset: 0, background: "rgba(20,18,58,0.82)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 55 }} onClick={() => setProfileOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 400, background: COLORS.card, borderRadius: 16, padding: 20 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
              <span style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink }}>الملف الشخصي</span>
              <button onClick={() => setProfileOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} color={COLORS.ink} /></button>
            </div>

            <label className="flex items-center gap-2" style={{ fontSize: 12, color: COLORS.muted, marginBottom: 6 }}><User size={12} /> الاسم</label>
            <input value={profileName} onChange={(e) => setProfileName(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 12, boxSizing: "border-box" }} />

            <label className="flex items-center gap-2" style={{ fontSize: 12, color: COLORS.muted, marginBottom: 6 }}><Phone size={12} /> رقم الموبايل</label>
            <input value={student.phone} disabled style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 12, boxSizing: "border-box", background: COLORS.paper, color: COLORS.muted }} />

            <label className="flex items-center gap-2" style={{ fontSize: 12, color: COLORS.muted, marginBottom: 6 }}><BookOpen size={12} /> الصف الدراسي</label>
            <select value={profileGrade} onChange={(e) => setProfileGrade(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 12, boxSizing: "border-box", background: COLORS.card, fontFamily: "'Tajawal', sans-serif" }}>
              {GRADES.map((g) => (<option key={g} value={g}>{g}</option>))}
            </select>

            <label className="flex items-center gap-2" style={{ fontSize: 12, color: COLORS.muted, marginBottom: 6 }}><KeyRound size={12} /> كلمة سر جديدة (اختياري)</label>
            <input value={profileNewPassword} onChange={(e) => setProfileNewPassword(e.target.value)} type="password" placeholder="سيبها فاضية لو مش عايز تغيّرها" style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, marginBottom: 10, boxSizing: "border-box" }} />

            {profileErr && <p style={{ color: COLORS.red, fontSize: 12.5, marginBottom: 8 }}>{profileErr}</p>}
            {profileMsg && <p style={{ color: COLORS.teal, fontSize: 12.5, marginBottom: 8 }}>{profileMsg}</p>}

            <button
              onClick={saveProfile}
              disabled={profileSaving}
              className="flex items-center justify-center gap-2 w-full"
              style={{ padding: "11px", borderRadius: 999, border: "none", background: `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, color: "#FFFFFF", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
            >
              {profileSaving ? <Loader2 size={16} className="animate-spin" /> : "حفظ التعديلات"}
            </button>
          </div>
        </div>
      )}

      {homeworkModal && (
        <div className="portal-open" style={{ position: "fixed", inset: 0, background: "rgba(14,21,32,0.88)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 55 }} onClick={() => setHomeworkModal(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 560, background: COLORS.card, borderRadius: 14, overflow: "hidden" }}>
            <div className="flex items-center justify-between" style={{ padding: "12px 14px", borderBottom: `1px solid ${COLORS.line}` }}>
              <span style={{ fontWeight: 800, fontSize: 14, color: COLORS.ink }}>الواجب</span>
              <button onClick={() => setHomeworkModal(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} color={COLORS.ink} /></button>
            </div>
            <img src={homeworkModal} alt="الواجب" style={{ width: "100%", display: "block" }} />
          </div>
        </div>
      )}

      <a href={SUPPORT_WA_LINK} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center" style={{ position: "fixed", bottom: 84, left: 16, width: 48, height: 48, borderRadius: "50%", background: "#22B573", boxShadow: "0 6px 18px rgba(47,143,124,0.4)", zIndex: 40 }}>
        <MessageCircle size={24} color="#fff" />
      </a>

      <button onClick={() => setChatOpen(true)} className="flex items-center justify-center" style={{ position: "fixed", bottom: 84, right: 16, width: 48, height: 48, borderRadius: "50%", border: "none", background: COLORS.gold, boxShadow: "0 8px 20px rgba(255,176,32,0.45)", zIndex: 40, cursor: "pointer" }} aria-label="اسأل المساعد الذكي">
        <Bot size={24} color="#191407" />
      </button>

      {chatOpen && (
        <div className="portal-open" style={{ position: "fixed", inset: 0, background: "rgba(20,18,58,0.82)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 60 }} onClick={() => setChatOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 480, height: "85vh", background: COLORS.card, borderRadius: "16px 16px 0 0", display: "flex", flexDirection: "column" }}>
            <div className="flex items-center justify-between" style={{ padding: "14px 16px", borderBottom: `1px solid ${COLORS.line}` }}>
              <div className="flex items-center gap-2">
                <Bot size={18} color={COLORS.red} />
                <span style={{ fontWeight: 800, fontSize: 14.5, color: COLORS.ink }}>اسأل عن المنهج</span>
              </div>
              <button onClick={() => setChatOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} color={COLORS.ink} /></button>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>
              {chatMessages.length === 0 && (
                <div className="text-center" style={{ color: COLORS.muted, padding: "30px 10px" }}>
                  <Bot size={30} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                  <p style={{ fontSize: 13 }}>اسألني أي سؤال في مادتك، وهحاول أساعدك أفهمها.</p>
                </div>
              )}
              <div className="flex flex-col" style={{ gap: 10 }}>
                {chatMessages.map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-start" : "flex-end" }}>
                    <div style={{ maxWidth: "80%", padding: "9px 13px", borderRadius: 12, fontSize: 13.5, lineHeight: 1.7, background: m.role === "user" ? COLORS.redSoft : COLORS.paper, color: COLORS.ink }}>
                      {m.content}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <div style={{ padding: "9px 13px", borderRadius: 12, background: COLORS.paper }}>
                      <Loader2 size={15} className="animate-spin" color={COLORS.muted} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2" style={{ padding: "12px 14px", borderTop: `1px solid ${COLORS.line}` }}>
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendChatMessage()}
                placeholder="اكتب سؤالك هنا..."
                style={{ flex: 1, padding: "11px 13px", borderRadius: 10, border: `1px solid ${COLORS.line}`, fontSize: 14, boxSizing: "border-box" }}
              />
              <button onClick={sendChatMessage} disabled={chatLoading} className="flex items-center justify-center" style={{ width: 42, height: 42, borderRadius: "50%", border: "none", background: `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, cursor: "pointer", flexShrink: 0 }}>
                <Send size={16} color="#191407" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ position: "fixed", bottom: 0, right: 0, left: 0, background: "#FFFFFF", borderTop: "1px solid #EDE4CF", boxShadow: "0 -6px 24px rgba(101,84,30,0.07)", zIndex: 45, paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="flex" style={{ maxWidth: 760, margin: "0 auto" }}>
          {[
            { id: "home", label: "الرئيسية", icon: Home },
            { id: "lectures", label: "محاضراتي", icon: BookOpen },
            { id: "results", label: "نتائجي", icon: Trophy },
            { id: "account", label: "حسابي", icon: User },
          ].map((t) => {
            const TIcon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} className="flex flex-col items-center justify-center" style={{ flex: 1, padding: "8px 0 7px", margin: "6px 5px", borderRadius: 18, background: active ? "#FBF0D9" : "none", border: "none", cursor: "pointer", color: active ? COLORS.ink : COLORS.muted, fontFamily: "'Tajawal', sans-serif" }}>
                <TIcon size={21} />
                <span style={{ fontSize: 10.5, fontWeight: active ? 800 : 600, marginTop: 3 }}>{t.label}</span>
                
              </button>
            );
          })}
        </div>
      </div>


      {privacyOpen && (
        <div className="portal-open" style={{ position: "fixed", inset: 0, background: "rgba(20,18,58,0.82)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, zIndex: 60 }} onClick={() => setPrivacyOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 480, maxHeight: "80vh", overflowY: "auto", background: COLORS.card, borderRadius: 24, padding: 22 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
              <span style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink }}>سياسة الخصوصية</span>
              <button onClick={() => setPrivacyOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} color={COLORS.ink} /></button>
            </div>
            <div style={{ fontSize: 13, color: COLORS.ink, lineHeight: 2 }}>
              <p style={{ marginBottom: 12 }}>منصة {PLATFORM_NAME} بتحترم خصوصيتك، وده ملخص بسيط لسياستنا:</p>
              <p style={{ marginBottom: 10 }}><strong>البيانات اللي بنجمعها:</strong> اسمك، رقم موبايلك، والصف الدراسي، وقت التسجيل.</p>
              <p style={{ marginBottom: 10 }}><strong>ليه بنجمعها:</strong> عشان نعرفك وندير حسابك، ونظبط المحاضرات المناسبة لصفك، ونتواصل معاك لو احتجنا.</p>
              <p style={{ marginBottom: 10 }}><strong>مين بيشوفها:</strong> {TEACHER_NAME} بس. مفيش بيانات بتتباع أو تتشارك مع أي جهة تانية.</p>
              <p style={{ marginBottom: 10 }}><strong>كلمة السر:</strong> بتتخزن مشفرة، محدش يقدر يشوفها كنص صريح — حتى إحنا.</p>
              <p style={{ marginBottom: 10 }}><strong>حقك في الحذف:</strong> تقدر تطلب حذف حسابك وبياناتك في أي وقت عن طريق التواصل معانا على واتساب.</p>
              <p style={{ color: COLORS.muted, fontSize: 12 }}>لأي سؤال، تواصل معنا مباشرة على واتساب {SUPPORT_PHONE}.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
