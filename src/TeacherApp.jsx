import React, { useState, useEffect, useCallback, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

const StatsCharts = React.lazy(() => import("./StatsCharts"));
import {
  Plus, Trash2, X, Loader2, BookOpen, ChevronDown,
  LogOut, Sparkles, Video, KeyRound, Check, Users, Phone, ClipboardCheck,
  Image as ImageIcon, Upload, Pencil, Menu, Wallet, FileCheck, Search, MessageCircle, Megaphone, Download, Trophy, UserCheck, Clock,
} from "lucide-react";
import { dbGet, dbSet, dbDelete, normalizeSubjects, toArray, compressImage, setTeacherScope, contentKey, studentsKey, submissionsKey, paymentsKey, quizResultsKey, redemptionsKey, announcementsKey, privateKey, TEACHERS_KEY, STUDENT_INDEX_KEY, FOUNDER_UID } from "./storage";
import { GRADES } from "./grades";
import { sendNewContentNotification } from "./onesignal";
import { loginTeacher, registerTeacher, logout as authLogout, onAuthChange, createStudentAccountByTeacher } from "./auth";

const COLORS = {
  ink: "#F4EFE6", inkDeep: "#FFFFFF", paper: "#131316", card: "#1C1C21",
  line: "#34343C", red: "#D9A404", redDark: "#A87F02", redSoft: "#2A2118",
  gold: "#E8B93C", goldSoft: "#2E2410", teal: "#3BA273", tealSoft: "#12291E",
  muted: "#B0A894", surface: "#1E1E22",
};

const TEACHER_NAME = "عبدالله أسامة";
const PLATFORM_NAME = "أكاديمية النخبة";

function LogoMark({ size = 50 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.28, background: "linear-gradient(135deg, #2A2A30, #1B1B1F)", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #C9A227", flexShrink: 0 }}>
      <Trophy size={Math.round(size * 0.52)} color="#E8B93C" />
    </div>
  );
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export default function TeacherApp() {
  const [ready, setReady] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [saving, setSaving] = useState(false);
  const [storageOffline, setStorageOffline] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUid, setCurrentUid] = useState(null);
  const [teacherProfile, setTeacherProfile] = useState(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [teacherRequests, setTeacherRequests] = useState([]);
  const [profileNameInput, setProfileNameInput] = useState("");
  const [profileSubjectInput, setProfileSubjectInput] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");
  const [checking, setChecking] = useState(false);

  const [subjectFormOpen, setSubjectFormOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectIcon, setNewSubjectIcon] = useState("");
  const [newSubjectGrade, setNewSubjectGrade] = useState(GRADES[0]);
  const [lectureForms, setLectureForms] = useState({});
  const [quizForms, setQuizForms] = useState({});
  const [editingLecture, setEditingLecture] = useState(null);
  const [editForms, setEditForms] = useState({});
  const [quizPanelOpen, setQuizPanelOpen] = useState(null);
  const [homeworkPanelOpen, setHomeworkPanelOpen] = useState(null);
  const [homeworkUploading, setHomeworkUploading] = useState(null);
  const [openSubject, setOpenSubject] = useState(null);
  const [justAdded, setJustAdded] = useState(null);

  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentPhone, setNewStudentPhone] = useState("");
  const [newStudentPassword, setNewStudentPassword] = useState("");
  const [newStudentGrade, setNewStudentGrade] = useState(GRADES[0]);
  const [newStudentError, setNewStudentError] = useState("");
  const [newStudentSaving, setNewStudentSaving] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [gradeForms, setGradeForms] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [annLoading, setAnnLoading] = useState(false);
  const [newAnnText, setNewAnnText] = useState("");
  const [annSaving, setAnnSaving] = useState(false);

  const [activeTab, setActiveTab] = useState("subjects");
  const [students, setStudents] = useState([]);
  const [studentQuery, setStudentQuery] = useState("");
  const [studentGradeFilter, setStudentGradeFilter] = useState("الكل");
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [quizResults, setQuizResults] = useState([]);
  const [quizResultsLoading, setQuizResultsLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthChange(async (user) => {
      if (!user) {
        setIsAdmin(false);
        setCurrentUid(null);
        setTeacherProfile(null);
        setNeedsProfile(false);
        setPendingApproval(false);
        setReady(true);
        return;
      }
      setCurrentUid(user.uid);
      setTeacherScope(user.uid);
      try {
        const prof = await dbGet(`${TEACHERS_KEY}/${user.uid}`);
        if (prof && prof.name) {
          if (user.uid === FOUNDER_UID) {
            if (prof.approved !== true) { try { await dbSet(`${TEACHERS_KEY}/${user.uid}`, { ...prof, approved: true }); } catch (e) {} }
            setTeacherProfile(prof);
            setIsAdmin(true);
            setNeedsProfile(false);
            setPendingApproval(false);
          } else if (prof.approved === true) {
            setTeacherProfile(prof);
            setIsAdmin(true);
            setNeedsProfile(false);
            setPendingApproval(false);
          } else {
            // مدرس سجل ولسه مدفعش — حسابه بيستنى تفعيل الإدارة
            setTeacherProfile(prof);
            setIsAdmin(false);
            setNeedsProfile(false);
            setPendingApproval(true);
          }
        } else if (user.uid === FOUNDER_UID) {
          // حساب المؤسس كان موجود قبل نظام المدرسين — اعمله ملف تلقائيًا
          const prof = { name: "أ. عبدالله أسامة", subject: "رياضيات", createdAt: Date.now(), approved: true };
          try {
            await dbSet(`${TEACHERS_KEY}/${user.uid}`, prof);
          } catch (e) {}
          setTeacherProfile(prof);
          setIsAdmin(true);
          setNeedsProfile(false);
        } else {
          setNeedsProfile(true);
          setIsAdmin(false);
          setPendingApproval(false);
        }
      } catch (e) {
        setNeedsProfile(true);
      }
      setReady(true);
    });
    return () => unsub();
  }, []);

  const saveTeacherProfile = async () => {
    const name = profileNameInput.trim();
    const subject = profileSubjectInput.trim();
    if (!name || !subject || !currentUid) return;
    setProfileSaving(true);
    try {
      const isFounder = currentUid === FOUNDER_UID;
      const prof = { name, subject, createdAt: Date.now(), approved: isFounder };
      await dbSet(`${TEACHERS_KEY}/${currentUid}`, prof);
      setTeacherProfile(prof);
      setNeedsProfile(false);
      if (isFounder) {
        setIsAdmin(true);
        toast.success("أهلًا بيك في أكاديمية النخبة");
      } else {
        setPendingApproval(true);
        toast.success("اتسجلت بنجاح — فاضل تفعيل حسابك");
      }
    } catch (e) {
      toast.error("متحفظش، جرب تاني");
    }
    setProfileSaving(false);
  };

  // نقل بيانات النسخة أحادية المعلم القديمة لحساب المؤسس (بتحصل مرة واحدة تلقائيًا)
  const runFounderMigration = async () => {
    try {
      const scopedContent = await dbGet(contentKey());
      if (scopedContent) return;
      const legacy = await dbGet("alabtal_content");
      if (!Array.isArray(legacy)) return;
      await dbSet(contentKey(), legacy);
      try {
        const lp = await dbGet("alabtal_content_private");
        if (lp && typeof lp === "object") {
          const entries = Object.entries(lp).filter(([, v]) => v && typeof v === "object" && ("code" in v || "link" in v));
          if (entries.length) {
            await dbSet(privateKey(), Object.fromEntries(entries));
            for (const [k] of entries) await dbDelete(`alabtal_content_private/${k}`);
          }
        }
      } catch (e) {}
      try {
        const ls = await dbGet("alabtal_students");
        if (ls && typeof ls === "object") {
          for (const [suid, prof] of Object.entries(ls)) {
            if (prof && typeof prof === "object" && prof.name) {
              await dbSet(`${studentsKey()}/${suid}`, prof);
              await dbSet(`${STUDENT_INDEX_KEY}/${suid}`, FOUNDER_UID);
              await dbDelete(`alabtal_students/${suid}`);
            }
          }
        }
      } catch (e) {}
      const moves = [
        ["alabtal_quiz_results", quizResultsKey()],
        ["alabtal_submissions", submissionsKey()],
        ["alabtal_payment_requests", paymentsKey()],
        ["alabtal_code_redemptions", redemptionsKey()],
        ["alabtal_announcements", announcementsKey()],
      ];
      for (const [legacyKey, scopedKey] of moves) {
        try {
          const lv = await dbGet(legacyKey);
          if (lv && typeof lv === "object") {
            await dbSet(scopedKey, lv);
            for (const k of Object.keys(lv)) await dbDelete(`${legacyKey}/${k}`);
          }
        } catch (e) {}
      }
      for (let i = 0; i < legacy.length; i++) {
        try {
          await dbDelete(`alabtal_content/${i}`);
        } catch (e) {}
      }
      toast.success("تم نقل بيانات المنصة لحسابك في أكاديمية النخبة");
    } catch (e) {}
  };

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      if (currentUid === FOUNDER_UID) await runFounderMigration();
      try {
        const c = await dbGet(contentKey());
        const list = normalizeSubjects(c);
        // الأكواد والروابط كانت بتتخزن في المحتوى العام — لو لسه موجودة هناك،
        // انقلها للعقدة الخاصة وامسحها من العام (هجرة تلقائية مرة واحدة)
        const rawHasSecrets = list.some((s) => s.lectures.some((l) => l.code || l.link));
        try {
          const priv = await dbGet(privateKey());
          if (priv && typeof priv === "object") {
            list.forEach((s) =>
              s.lectures.forEach((l) => {
                if (priv[l.id]) {
                  if (priv[l.id].code) l.code = priv[l.id].code;
                  if (priv[l.id].link) l.link = priv[l.id].link;
                }
              })
            );
          }
        } catch (e) {}
        setSubjects(list);
        if (rawHasSecrets) {
          try {
            const privMap = {};
            list.forEach((s) =>
              s.lectures.forEach((l) => {
                privMap[l.id] = { code: l.code || "", link: l.link || "" };
              })
            );
            await dbSet(privateKey(), privMap);
            const publicCopy = list.map((s) => ({
              ...s,
              lectures: s.lectures.map((l) => {
                const { code, link, ...rest } = l;
                return rest;
              }),
            }));
            await dbSet(contentKey(), publicCopy);
          } catch (e) {}
        }
      } catch (e) {}
    })();
  }, [isAdmin]);

  const saveChainRef = useRef(Promise.resolve());
  const persist = useCallback((next) => {
    setSaving(true);
    saveChainRef.current = saveChainRef.current.then(async () => {
      try {
        // النسخة العامة من غير الأكواد والروابط (دول في العقدة الخاصة بس)
        const publicCopy = (next || []).map((s) => ({
          ...s,
          lectures: (s.lectures || []).map((l) => {
            const { code, link, ...rest } = l;
            return rest;
          }),
        }));
        await dbSet(contentKey(), publicCopy);
        setStorageOffline(false);
      } catch (e) {
        setStorageOffline(true);
      }
      // نسخة موازية من الأكواد والروابط في عقدة خاصة (alabtal_content_private)
      // عشان التحقق يبقى على السيرفر — فشلها مش بيوقف الحفظ الأساسي
      try {
        const priv = {};
        (next || []).forEach((s) => {
          (s.lectures || []).forEach((l) => {
            priv[l.id] = { code: l.code || "", link: l.link || "" };
          });
        });
        await dbSet(privateKey(), priv);
      } catch (e) {}
      setSaving(false);
    });
    return saveChainRef.current;
  }, []);

  const updateSubjects = (updater) => {
    setSubjects((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      persist(next);
      return next;
    });
  };

  const handleAdminSubmit = async () => {
    const email = adminEmail.trim();
    const password = adminPassword;
    if (!email || !password) { setAdminError("اكتب الإيميل وكلمة السر."); return; }
    setAdminError("");
    setChecking(true);
    try {
      if (authMode === "register") {
        await registerTeacher(email, password);
      } else {
        await loginTeacher(email, password);
      }
      setAdminPassword("");
    } catch (e) {
      const code = e.code || "";
      if (code.includes("email-already-in-use")) setAdminError("الإيميل ده متسجل قبل كده. جرب تسجيل الدخول بدل كده.");
      else if (code.includes("wrong-password") || code.includes("invalid-credential")) setAdminError("كلمة السر غلط.");
      else if (code.includes("user-not-found")) setAdminError("الإيميل ده مش متسجل. سجل حساب جديد الأول.");
      else if (code.includes("weak-password")) setAdminError("كلمة السر لازم تكون 6 حروف/أرقام على الأقل.");
      else if (code.includes("invalid-email")) setAdminError("الإيميل مش صحيح.");
      else setAdminError("تعذر الاتصال. تأكد إنك ظبطت إعدادات Firebase صح في src/firebase.js");
    }
    setChecking(false);
  };

  const handleAdminLogout = async () => {
    try { await authLogout(); } catch (e) {}
  };

  const loadStudents = async () => {
    setStudentsLoading(true);
    try {
      const raw = await dbGet(studentsKey());
      const entries = raw && typeof raw === "object" ? Object.entries(raw) : [];
      const list = entries.map(([uid, rec]) => ({ ...rec, uid }));
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setStudents(list);
    } catch (e) {
      setStudents([]);
    }
    setStudentsLoading(false);
  };

  const loadQuizResults = async () => {
    setQuizResultsLoading(true);
    try {
      const raw = await dbGet(quizResultsKey());
      const perLecture = toArray(raw);
      const flat = perLecture.flatMap((lectureResults) => toArray(lectureResults)).filter(Boolean);
      flat.sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));
      setQuizResults(flat);
    } catch (e) {
      setQuizResults([]);
    }
    setQuizResultsLoading(false);
  };

  useEffect(() => {
    if (isAdmin) {
      loadSubmissions();
      loadPayments();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && activeTab === "homework") loadSubmissions();
    if (isAdmin && activeTab === "payments") loadPayments();
    if (isAdmin && activeTab === "students") loadStudents();
    if (isAdmin && activeTab === "announce") loadAnnouncements();
    if (isAdmin && activeTab === "teachers") loadTeacherRequests();
    if (isAdmin && activeTab === "quizzes") {
      loadQuizResults();
      loadStudents();
    }
  }, [isAdmin, activeTab]);

  // طلبات تفعيل المدرسين الجدد (للمؤسس بس — التسجيل ما بيكملش غير بعد الدفع والتفعيل)
  const loadTeacherRequests = async () => {
    try {
      const all = await dbGet(TEACHERS_KEY);
      if (all && typeof all === "object") {
        setTeacherRequests(Object.entries(all).filter(([uid, t]) => uid !== FOUNDER_UID && t && t.name && t.approved !== true).map(([uid, t]) => ({ uid, ...t })));
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (isAdmin && currentUid === FOUNDER_UID) loadTeacherRequests();
  }, [isAdmin, currentUid]);

  const approveTeacher = async (t) => {
    try {
      await dbSet(`${TEACHERS_KEY}/${t.uid}`, { name: t.name, subject: t.subject, createdAt: t.createdAt || Date.now(), approved: true, approvedAt: Date.now() });
      setTeacherRequests((p) => p.filter((x) => x.uid !== t.uid));
      toast.success(`اتفعّل حساب ${t.name}`);
    } catch (e) { toast.error("التفعيل فشل، جرب تاني"); }
  };

  const rejectTeacher = async (t) => {
    try {
      await dbDelete(`${TEACHERS_KEY}/${t.uid}`);
      setTeacherRequests((p) => p.filter((x) => x.uid !== t.uid));
      toast.success("اتشال الطلب");
    } catch (e) { toast.error("الحذف فشل، جرب تاني"); }
  };

  const filteredStudents = students.filter((st) => {
    const q = studentQuery.trim();
    const matchQ = !q || (st.name || "").includes(q) || (st.phone || "").includes(q);
    const matchG = studentGradeFilter === "الكل" || st.grade === studentGradeFilter;
    return matchQ && matchG;
  });

  const gradeBreakdown = GRADES.map((g) => ({
    grade: g,
    count: students.filter((s) => s.grade === g).length,
  })).filter((g) => g.count > 0);

  const lectureViewCounts = (() => {
    const counts = {};
    const unlockCounts = {};
    students.forEach((s) => {
      const progress = s.progress && typeof s.progress === "object" ? s.progress : {};
      Object.keys(progress).forEach((lectureId) => {
        if (progress[lectureId]) counts[lectureId] = (counts[lectureId] || 0) + 1;
      });
      const unlocked = s.unlocked && typeof s.unlocked === "object" ? s.unlocked : {};
      Object.keys(unlocked).forEach((lectureId) => {
        if (unlocked[lectureId]) unlockCounts[lectureId] = (unlockCounts[lectureId] || 0) + 1;
      });
    });
    const rows = [];
    subjects.forEach((subj) => {
      (subj.lectures || []).forEach((l) => {
        if (counts[l.id] || unlockCounts[l.id]) rows.push({ title: l.title, subject: subj.name, count: counts[l.id] || 0, unlockCount: unlockCounts[l.id] || 0 });
      });
    });
    return rows.sort((a, b) => (b.count - a.count) || (b.unlockCount - a.unlockCount));
  })();

  const deleteStudent = async (studentUid) => {
    if (!window.confirm("متأكد إنك عايز تمسح الطالب ده وكل بياناته؟")) return;
    try {
      await dbDelete(`${studentsKey()}/${studentUid}`);
    } catch (e) {}
    try { await dbDelete(`${STUDENT_INDEX_KEY}/${studentUid}`); } catch (e) {}
    try { await dbDelete(`${paymentsKey()}/${studentUid}`); } catch (e) {}
    const lectureIds = subjects.flatMap((s) => (s.lectures || []).map((l) => l.id));
    await Promise.all(
      lectureIds.flatMap((lectureId) => [
        dbDelete(`${quizResultsKey()}/${lectureId}/${studentUid}`).catch(() => {}),
        dbDelete(`${submissionsKey()}/${lectureId}/${studentUid}`).catch(() => {}),
      ])
    );
    setStudents((prev) => prev.filter((s) => s.uid !== studentUid));
    toast.success("اتمسح الطالب وبياناته");
  };

  const loadSubmissions = async () => {
    setSubmissionsLoading(true);
    try {
      const raw = await dbGet(submissionsKey());
      const rows = [];
      if (raw && typeof raw === "object") {
        Object.entries(raw).forEach(([lectureId, byStudent]) => {
          Object.entries(byStudent || {}).forEach(([studentUid, node]) => {
            if (!node || !node.answer) return;
            rows.push({
              lectureId,
              studentUid,
              ...node.answer,
              grading: node.grading && (node.grading.gradedAt || 0) >= (node.answer.submittedAt || 0) ? node.grading : null,
            });
          });
        });
      }
      rows.sort((a, b) => {
        const ap = a.grading ? 1 : 0;
        const bp = b.grading ? 1 : 0;
        if (ap !== bp) return ap - bp;
        return (b.submittedAt || 0) - (a.submittedAt || 0);
      });
      setSubmissions(rows);
    } catch (e) {
      setSubmissions([]);
    }
    setSubmissionsLoading(false);
  };

  const gradeSubmission = async (row) => {
    const form = gradeForms[`${row.lectureId}/${row.studentUid}`] || {};
    if (!(form.score || "").trim() && !(form.note || "").trim()) return;
    const grading = {
      status: "graded",
      score: (form.score || "").trim(),
      note: (form.note || "").trim(),
      gradedAt: Date.now(),
    };
    try {
      await dbSet(`${submissionsKey()}/${row.lectureId}/${row.studentUid}/grading`, grading);
      setSubmissions((prev) =>
        prev.map((r) => (r.lectureId === row.lectureId && r.studentUid === row.studentUid ? { ...r, grading } : r))
      );
      toast.success("اتصحح الواجب");
    } catch (e) {}
  };

  const loadPayments = async () => {
    setPaymentsLoading(true);
    try {
      const raw = await dbGet(paymentsKey());
      const rows = [];
      if (raw && typeof raw === "object") {
        Object.entries(raw).forEach(([studentUid, byRequest]) => {
          Object.entries(byRequest || {}).forEach(([requestId, node]) => {
            if (!node || !node.request) return;
            rows.push({ studentUid, requestId, ...node.request, decision: node.decision || null });
          });
        });
      }
      rows.sort((a, b) => {
        const ap = a.decision ? 1 : 0;
        const bp = b.decision ? 1 : 0;
        if (ap !== bp) return ap - bp;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      setPaymentRequests(rows);
    } catch (e) {
      setPaymentRequests([]);
    }
    setPaymentsLoading(false);
  };

  const decidePayment = async (row, status) => {
    const decision = { status, decidedAt: Date.now() };
    try {
      await dbSet(`${paymentsKey()}/${row.studentUid}/${row.requestId}/decision`, decision);
      setPaymentRequests((prev) =>
        prev.map((r) => (r.studentUid === row.studentUid && r.requestId === row.requestId ? { ...r, decision } : r))
      );
      toast.success(status === "approved" ? "اتقبل الطلب — ابعت الأكواد للطالب" : "اترفض الطلب");
    } catch (e) {}
  };

  const loadAnnouncements = async () => {
    setAnnLoading(true);
    try {
      const raw = await dbGet(announcementsKey());
      const list = raw && typeof raw === "object"
        ? Object.entries(raw).map(([id, node]) => ({ id, ...node })).sort((a, b) => (b.at || 0) - (a.at || 0))
        : [];
      setAnnouncements(list);
    } catch (e) {
      setAnnouncements([]);
    }
    setAnnLoading(false);
  };

  const addAnnouncement = async () => {
    const text = newAnnText.trim();
    if (!text) return;
    setAnnSaving(true);
    try {
      const id = uid();
      const item = { text, at: Date.now() };
      await dbSet(`${announcementsKey()}/${id}`, item);
      setAnnouncements((prev) => [{ id, ...item }, ...prev]);
      setNewAnnText("");
      toast.success("اتنشر الإعلان للطلاب");
    } catch (e) {
      toast.error("الإعلان متبعتش — لو القواعد لسه متحدّثتش في Firebase، حدّثها الأول");
    }
    setAnnSaving(false);
  };

  const deleteAnnouncement = async (id) => {
    try {
      await dbDelete(`${announcementsKey()}/${id}`);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      toast.success("اتمسح الإعلان");
    } catch (e) {
      toast.error("متسمحش، جرب تاني");
    }
  };

  const exportStudentsCsv = () => {
    const rows = [["الاسم", "الموبايل", "الصف", "محاضرات مخلّصة"]];
    students.forEach((st) => {
      const done = st.progress && typeof st.progress === "object" ? Object.values(st.progress).filter(Boolean).length : 0;
      rows.push([st.name || "", st.phone || "", st.grade || "", String(done)]);
    });
    const csv = "\ufeff" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "students.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const createStudent = async () => {
    const name = newStudentName.trim();
    const phone = newStudentPhone.trim();
    const password = newStudentPassword;
    if (!name) { setNewStudentError("اكتب اسم الطالب."); return; }
    if (!phone || phone.length < 8) { setNewStudentError("اكتب رقم موبايل صحيح."); return; }
    if (!password || password.length < 6) { setNewStudentError("كلمة السر لازم 6 حروف/أرقام على الأقل."); return; }
    setNewStudentError("");
    setNewStudentSaving(true);
    try {
      const uid = await createStudentAccountByTeacher(phone, password);
      await dbSet(`${STUDENT_INDEX_KEY}/${uid}`, currentUid);
      await dbSet(`${studentsKey()}/${uid}`, { name, phone, grade: newStudentGrade, createdAt: Date.now() });
      setNewStudentName("");
      setNewStudentPhone("");
      setNewStudentPassword("");
      toast.success("اتضاف الطالب");
      await loadStudents();
    } catch (e) {
      const code = e.code || "";
      if (code.includes("email-already-in-use")) setNewStudentError("الرقم ده مسجل قبل كده.");
      else if (code.includes("weak-password")) setNewStudentError("كلمة السر ضعيفة، لازم 6 حروف/أرقام على الأقل.");
      else setNewStudentError("تعذر إنشاء الحساب، جرب تاني.");
    }
    setNewStudentSaving(false);
  };

  const addSubject = () => {
    const name = newSubjectName.trim();
    if (!name) return;
    updateSubjects((prev) => [...prev, { id: uid(), name, icon: newSubjectIcon.trim() || "📘", grade: newSubjectGrade, lectures: [] }]);
    setNewSubjectName("");
    setNewSubjectIcon("");
    setSubjectFormOpen(false);
  };

  const deleteSubject = (id) => {
    if (!window.confirm("متأكد إنك عايز تمسح المادة دي وكل محاضراتها؟")) return;
    updateSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const addLecture = (subjectId) => {
    const form = lectureForms[subjectId] || {};
    const title = (form.title || "").trim();
    const link = (form.link || "").trim();
    const code = (form.code || "").trim();
    if (!title || !link || !code) return;
    const subject = subjects.find((s) => s.id === subjectId);
    updateSubjects((prev) =>
      prev.map((s) => (s.id === subjectId ? { ...s, lectures: [...s.lectures, { id: uid(), title, link, code, quiz: [] }] } : s))
    );
    setLectureForms((prev) => ({ ...prev, [subjectId]: { title: "", link: "", code: "" } }));
    setJustAdded(subjectId);
    setTimeout(() => setJustAdded(null), 1200);
    sendNewContentNotification(`محاضرة جديدة: ${title}`, subject?.grade);
  };

  const deleteLecture = (subjectId, lectureId) => {
    updateSubjects((prev) =>
      prev.map((s) => (s.id === subjectId ? { ...s, lectures: s.lectures.filter((l) => l.id !== lectureId) } : s))
    );
  };

  const editLecture = (subjectId, lectureId) => {
    const form = editForms[lectureId] || {};
    const existing = subjects.find((s) => s.id === subjectId)?.lectures.find((l) => l.id === lectureId);
    const title = (form.title ?? existing?.title ?? "").trim();
    const link = (form.link ?? existing?.link ?? "").trim();
    const code = (form.code ?? existing?.code ?? "").trim();
    if (!title || !link || !code) return;
    updateSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? { ...s, lectures: s.lectures.map((l) => (l.id === lectureId ? { ...l, title, link, code } : l)) }
          : s
      )
    );
    setEditingLecture(null);
  };

  const moveLecture = (subjectId, lectureId, direction) => {
    updateSubjects((prev) =>
      prev.map((s) => {
        if (s.id !== subjectId) return s;
        const idx = s.lectures.findIndex((l) => l.id === lectureId);
        const swapWith = direction === "up" ? idx - 1 : idx + 1;
        if (idx < 0 || swapWith < 0 || swapWith >= s.lectures.length) return s;
        const next = [...s.lectures];
        [next[idx], next[swapWith]] = [next[swapWith], next[idx]];
        return { ...s, lectures: next };
      })
    );
  };

  const addQuizQuestion = (subjectId, lectureId) => {
    const form = quizForms[lectureId] || {};
    const q = (form.q || "").trim();
    const options = [0, 1, 2, 3].map((i) => (form[`opt${i}`] || "").trim());
    const correct = form.correct ?? 0;
    if (!q || options.some((o) => !o)) return;
    updateSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? { ...s, lectures: s.lectures.map((l) => (l.id === lectureId ? { ...l, quiz: [...(l.quiz || []), { id: uid(), q, options, correct }] } : l)) }
          : s
      )
    );
    setQuizForms((prev) => ({ ...prev, [lectureId]: { q: "", opt0: "", opt1: "", opt2: "", opt3: "", correct: 0 } }));
  };

  const deleteQuizQuestion = (subjectId, lectureId, questionId) => {
    updateSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? { ...s, lectures: s.lectures.map((l) => (l.id === lectureId ? { ...l, quiz: (l.quiz || []).filter((q) => q.id !== questionId) } : l)) }
          : s
      )
    );
  };

  const uploadHomework = async (subjectId, lectureId, file) => {
    if (!file) return;
    setHomeworkUploading(lectureId);
    try {
      const data = await compressImage(file);
      updateSubjects((prev) =>
        prev.map((s) =>
          s.id === subjectId
            ? { ...s, lectures: s.lectures.map((l) => (l.id === lectureId ? { ...l, homework: data } : l)) }
            : s
        )
      );
    } catch (e) {}
    setHomeworkUploading(null);
  };

  const removeHomework = (subjectId, lectureId) => {
    updateSubjects((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? { ...s, lectures: s.lectures.map((l) => (l.id === lectureId ? { ...l, homework: null } : l)) }
          : s
      )
    );
  };

  const pendingSubmissions = submissions.filter((s) => !s.grading).length;
  const pendingPayments = paymentRequests.filter((r) => !r.decision).length;
  const TAB_TITLES = {
    subjects: "المواد",
    students: "الطلاب",
    homework: "المهام والتصحيح",
    payments: "طلبات الدفع",
    quizzes: "الإحصائيات",
    announce: "الإعلانات",
    teachers: "طلبات المدرسين",
  };
  const MENU_ITEMS = [
    { key: "subjects", label: "المواد", icon: BookOpen, badge: 0 },
    { key: "students", label: "الطلاب", icon: Users, badge: 0 },
    { key: "homework", label: "المهام والتصحيح", icon: FileCheck, badge: pendingSubmissions },
    { key: "payments", label: "طلبات الدفع", icon: Wallet, badge: pendingPayments },
    { key: "quizzes", label: "الإحصائيات", icon: ClipboardCheck, badge: 0 },
    { key: "announce", label: "الإعلانات", icon: Megaphone, badge: 0 },
    ...(currentUid === FOUNDER_UID ? [{ key: "teachers", label: "طلبات المدرسين", icon: UserCheck, badge: teacherRequests.length }] : []),
  ];

  if (!ready) {
    return (
      <div dir="rtl" style={{ minHeight: "100vh", background: COLORS.paper, fontFamily: "'Tajawal', sans-serif" }}>
        <div style={{ background: "linear-gradient(135deg, #1E1E22, #101013)", padding: "24px 16px 28px" }}>
          <div style={{ maxWidth: 760, margin: "0 auto" }} className="flex items-center gap-3">
            <div className="animate-pulse" style={{ width: 46, height: 46, borderRadius: 13, background: "rgba(255,255,255,0.10)" }} />
            <div>
              <div className="animate-pulse" style={{ width: 150, height: 15, borderRadius: 6, background: "rgba(255,255,255,0.10)", marginBottom: 8 }} />
              <div className="animate-pulse" style={{ width: 95, height: 11, borderRadius: 6, background: "rgba(255,255,255,0.07)" }} />
            </div>
          </div>
        </div>
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "20px 16px" }} className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse" style={{ height: 80, borderRadius: 14, background: COLORS.card, border: `1px solid ${COLORS.line}` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" style={{ minHeight: "100vh", background: COLORS.paper, fontFamily: "'Tajawal', sans-serif" }}>
      <style>{`
        @keyframes tabIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .tab-enter { animation: tabIn 0.28s ease both; }
        @media (prefers-reduced-motion: reduce) { .tab-enter { animation: none; } }
        input, select, textarea { color: ${COLORS.ink}; }
        input::placeholder, textarea::placeholder { color: ${COLORS.muted}; opacity: 1; }
        select option { background: ${COLORS.card}; color: ${COLORS.ink}; }
      `}</style>
      {!isAdmin ? (
        pendingApproval ? (
        <div className="flex items-center justify-center px-6" style={{ minHeight: "100vh" }}>
          <div className="w-full" style={{ maxWidth: 380 }}>
            <div className="flex items-center justify-center" style={{ marginBottom: 18 }}>
              <LogoMark size={72} />
            </div>
            <h1 className="text-center" style={{ fontWeight: 900, fontSize: 25, color: COLORS.ink, marginBottom: 4 }}>حسابك قيد التفعيل</h1>
            <p className="text-center" style={{ color: COLORS.muted, fontSize: 13.5, marginBottom: 26 }}>أهلًا {teacherProfile?.name || ""} — تسجيلك وصلنا بنجاح</p>
            <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 18, padding: 22, textAlign: "center" }}>
              <Clock size={34} color={COLORS.gold} style={{ margin: "0 auto 12px" }} />
              <p style={{ fontSize: 14.5, color: COLORS.ink, lineHeight: 1.9 }}>عشان لوحة التحكم بتاعتك تفتح، لازم الاشتراك يتدفع الأول. كلّم إدارة الأكاديمية على واتساب وهيتم تفعيل حسابك فورًا بعد الدفع.</p>
              <a href={`https://wa.me/201068350551?text=${encodeURIComponent(`سلام، أنا ${teacherProfile?.name || ""}، مدرس ${teacherProfile?.subject || ""}. سجلت في أكاديمية النخبة وعايز أفعّل حسابي.`)}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2" style={{ width: "100%", marginTop: 16, padding: "13px 14px", borderRadius: 11, background: "#1FA855", color: "#fff", fontSize: 15, fontWeight: 700, textDecoration: "none", boxSizing: "border-box" }}>
                <MessageCircle size={18} /> كلّم الإدارة واتساب
              </a>
              <button onClick={() => window.location.reload()} style={{ width: "100%", marginTop: 10, padding: "11px", borderRadius: 11, border: `1px solid ${COLORS.line}`, background: "transparent", color: COLORS.ink, fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>دفعت؟ حدّث الحالة</button>
              <button onClick={handleAdminLogout} style={{ width: "100%", marginTop: 6, padding: "10px", borderRadius: 11, border: "none", background: "transparent", color: COLORS.muted, fontSize: 13, cursor: "pointer" }}>تسجيل الخروج</button>
            </div>
          </div>
        </div>
        ) : needsProfile ? (
        <div className="flex items-center justify-center px-6" style={{ minHeight: "100vh" }}>
          <div className="w-full" style={{ maxWidth: 380 }}>
            <div className="flex items-center justify-center" style={{ marginBottom: 18 }}>
              <LogoMark size={72} />
            </div>
            <h1 className="text-center" style={{ fontWeight: 900, fontSize: 25, color: COLORS.ink, marginBottom: 4 }}>كمّل ملفك كمدرس</h1>
            <p className="text-center" style={{ color: COLORS.muted, fontSize: 13.5, marginBottom: 26 }}>خطوة أخيرة وتبدأ تضيف موادك ومحاضراتك وطلابك</p>
            <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 18, padding: 22 }}>
              <label style={{ fontSize: 13, color: COLORS.muted, display: "block", marginBottom: 8 }}>اسمك كمعلم (بيظهر للطلاب)</label>
              <input value={profileNameInput} onChange={(e) => setProfileNameInput(e.target.value)} placeholder="مثال: أ. أحمد سامي" style={{ width: "100%", padding: "13px 14px", borderRadius: 11, border: `1px solid ${COLORS.line}`, fontSize: 15, background: COLORS.paper, color: COLORS.ink, boxSizing: "border-box", marginBottom: 12 }} />
              <label style={{ fontSize: 13, color: COLORS.muted, display: "block", marginBottom: 8 }}>المادة اللي بتدرّسها</label>
              <input value={profileSubjectInput} onChange={(e) => setProfileSubjectInput(e.target.value)} placeholder="مثال: رياضيات / فيزياء / لغة عربية" style={{ width: "100%", padding: "13px 14px", borderRadius: 11, border: `1px solid ${COLORS.line}`, fontSize: 15, background: COLORS.paper, color: COLORS.ink, boxSizing: "border-box" }} />
              <button onClick={saveTeacherProfile} disabled={profileSaving || !profileNameInput.trim() || !profileSubjectInput.trim()} className="flex items-center justify-center gap-2" style={{ width: "100%", marginTop: 16, padding: "13px 14px", borderRadius: 11, border: "none", background: `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, color: "#191407", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
                {profileSaving ? <Loader2 size={18} className="animate-spin" /> : "ابدأ"}
              </button>
              <button onClick={handleAdminLogout} style={{ width: "100%", marginTop: 10, padding: "10px", borderRadius: 11, border: "none", background: "transparent", color: COLORS.muted, fontSize: 13, cursor: "pointer" }}>تسجيل الخروج</button>
            </div>
          </div>
        </div>
        ) : (
        <div className="flex items-center justify-center px-6" style={{ minHeight: "100vh" }}>
          <div className="w-full" style={{ maxWidth: 380 }}>
            <div className="flex items-center justify-center" style={{ marginBottom: 18 }}>
              <LogoMark size={72} />
            </div>
            <h1 className="text-center" style={{ fontWeight: 900, fontSize: 27, color: COLORS.ink, marginBottom: 4 }}>لوحة {PLATFORM_NAME}</h1>
            <p className="text-center" style={{ color: COLORS.muted, fontSize: 13.5, marginBottom: 26 }}>دخول المدرسين — إدارة المواد والمحاضرات والطلاب</p>

            <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 18, padding: 22, boxShadow: "0 8px 30px rgba(22,31,43,0.06)" }}>
              <div className="flex" style={{ marginBottom: 16, background: COLORS.paper, borderRadius: 10, padding: 4 }}>
                <button
                  onClick={() => { setAuthMode("login"); setAdminError(""); }}
                  style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700, background: authMode === "login" ? COLORS.surface : "transparent", color: authMode === "login" ? "#fff" : COLORS.muted }}
                >
                  تسجيل دخول
                </button>
                <button
                  onClick={() => { setAuthMode("register"); setAdminError(""); }}
                  style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13.5, fontWeight: 700, background: authMode === "register" ? COLORS.surface : "transparent", color: authMode === "register" ? "#fff" : COLORS.muted }}
                >
                  حساب جديد
                </button>
              </div>
              <label className="flex items-center gap-2" style={{ fontSize: 13, color: COLORS.muted, marginBottom: 8 }}><KeyRound size={14} /> الإيميل</label>
              <input
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="example@gmail.com"
                type="email"
                autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
                style={{ width: "100%", padding: "13px 14px", borderRadius: 11, border: `1px solid ${COLORS.line}`, fontSize: 15, background: COLORS.paper, color: COLORS.ink, boxSizing: "border-box", marginBottom: 10 }}
              />
              <label className="flex items-center gap-2" style={{ fontSize: 13, color: COLORS.muted, marginBottom: 8 }}>كلمة السر</label>
              <input
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdminSubmit()}
                placeholder="******"
                type="password"
                style={{ width: "100%", padding: "13px 14px", borderRadius: 11, border: `1px solid ${COLORS.line}`, fontSize: 15, background: COLORS.paper, color: COLORS.ink, boxSizing: "border-box" }}
              />
              {adminError && <p style={{ color: "#F26D6D", fontSize: 13, marginTop: 8 }}>{adminError}</p>}
              <button
                onClick={handleAdminSubmit}
                disabled={checking}
                className="flex items-center justify-center gap-2"
                style={{ width: "100%", marginTop: 14, padding: "13px 14px", borderRadius: 11, border: "none", background: `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, color: "#191407", fontSize: 15, fontWeight: 700, cursor: "pointer" }}
              >
                {checking ? <Loader2 size={18} className="animate-spin" /> : authMode === "register" ? "إنشاء الحساب" : "دخول"}
              </button>
            </div>
          </div>
        </div>
        )
      ) : (
        <>
          <div style={{ background: `linear-gradient(135deg, #1E1E22, #101013)`, padding: "26px 16px 30px" }}>
            <div className="flex items-center justify-between" style={{ maxWidth: 760, margin: "0 auto" }}>
              <div className="flex items-center gap-3">
                <LogoMark size={46} />
                <div>
                  <h1 style={{ fontWeight: 900, fontSize: 21, color: "#fff" }}>لوحة تحكم {PLATFORM_NAME}</h1>
                  <p style={{ fontSize: 12, color: "#B0A894" }}>{teacherProfile?.name || ""}{teacherProfile?.subject ? ` · ${teacherProfile.subject}` : ""}</p>
                </div>
              </div>
              <button onClick={handleAdminLogout} className="flex items-center gap-1" style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 10, padding: "8px 12px", fontSize: 12.5, color: "#fff", cursor: "pointer" }}>
                <LogOut size={14} /> خروج
              </button>
            </div>
          </div>

          <div style={{ maxWidth: 760, margin: "0 auto", padding: "22px 16px 60px" }}>
            {storageOffline && (
              <div style={{ background: COLORS.redSoft, border: `1px solid ${COLORS.red}`, borderRadius: 12, padding: "12px 14px", marginBottom: 18 }}>
                <p style={{ fontSize: 12.5, color: COLORS.ink, lineHeight: 1.6 }}>تعذر الحفظ. تأكد من اتصال النت ورابط قاعدة البيانات في src/storage.js</p>
              </div>
            )}

            <div className="flex items-center gap-3" style={{ marginBottom: 18 }}>
              <button
                onClick={() => setMenuOpen(true)}
                className="flex items-center justify-center"
                style={{ width: 42, height: 42, borderRadius: 11, border: `1px solid ${COLORS.line}`, background: COLORS.card, cursor: "pointer", position: "relative" }}
                aria-label="القائمة"
              >
                <Menu size={19} color={COLORS.ink} />
                {(pendingSubmissions + pendingPayments) > 0 && (
                  <span style={{ position: "absolute", top: -5, left: -5, minWidth: 18, height: 18, borderRadius: 9, background: COLORS.gold, color: "#131316", fontSize: 10.5, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>
                    {pendingSubmissions + pendingPayments}
                  </span>
                )}
              </button>
              <span style={{ fontSize: 15, fontWeight: 800, color: COLORS.ink }}>{TAB_TITLES[activeTab]}</span>
            </div>

            <div className="flex" style={{ gap: 8, overflowX: "auto", paddingBottom: 6, marginBottom: 14, scrollbarWidth: "none" }}>
              {MENU_ITEMS.map((item) => {
                const ItemIcon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button key={item.key} onClick={() => setActiveTab(item.key)} className="pressable flex items-center gap-2" style={{ flexShrink: 0, padding: "9px 14px", borderRadius: 999, border: `1px solid ${active ? COLORS.gold : COLORS.line}`, background: active ? `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})` : COLORS.card, color: active ? "#191407" : COLORS.ink, fontSize: 12.5, fontWeight: 800, cursor: "pointer", fontFamily: "'Tajawal', sans-serif" }}>
                    <ItemIcon size={15} />
                    {item.label}
                    {item.badge > 0 && (
                      <span style={{ fontSize: 10, background: active ? "#131316" : COLORS.gold, color: active ? COLORS.gold : "#131316", borderRadius: 999, minWidth: 17, height: 17, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, padding: "0 4px" }}>{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div key={activeTab} className="tab-enter">
            {activeTab === "subjects" && (
            <>
            <div className="grid grid-cols-2" style={{ gap: 10, marginBottom: 16 }}>
              {[
                { label: "المواد", value: subjects.length, icon: BookOpen, tab: null },
                { label: "المحاضرات", value: subjects.reduce((a, s) => a + (s.lectures ? s.lectures.length : 0), 0), icon: Video, tab: null },
                { label: "واجبات مستنية تصحيح", value: pendingSubmissions, icon: FileCheck, tab: "homework" },
                { label: "طلبات دفع مستنية", value: pendingPayments, icon: Wallet, tab: "payments" },
              ].map((c) => {
                const CIcon = c.icon;
                return (
                  <button key={c.label} onClick={() => c.tab && setActiveTab(c.tab)} style={{ textAlign: "right", background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 14, padding: "13px 15px", cursor: c.tab ? "pointer" : "default", fontFamily: "'Tajawal', sans-serif" }}>
                    <div className="flex items-center justify-between">
                      <span style={{ fontSize: 22, fontWeight: 900, color: COLORS.gold }}>{c.value}</span>
                      <CIcon size={17} color={COLORS.muted} />
                    </div>
                    <p style={{ fontSize: 11.5, color: COLORS.muted, marginTop: 3 }}>{c.label}</p>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
              <div className="flex items-center gap-2">
                <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>المواد</span>
                <span style={{ fontSize: 11, background: COLORS.goldSoft, color: COLORS.ink, padding: "2px 9px", borderRadius: 999, fontWeight: 700 }}>{subjects.length}</span>
              </div>
              {saving && <span className="flex items-center gap-1" style={{ fontSize: 11.5, color: COLORS.teal }}><Loader2 size={12} className="animate-spin" /> بيحفظ</span>}
            </div>

            {subjectFormOpen ? (
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 14, padding: 16, marginBottom: 16 }}>
                <div className="flex gap-2" style={{ marginBottom: 10 }}>
                  <input
                    value={newSubjectIcon}
                    onChange={(e) => setNewSubjectIcon(e.target.value)}
                    placeholder="📘"
                    maxLength={2}
                    style={{ width: 54, padding: "11px 0", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 18, textAlign: "center", boxSizing: "border-box" }}
                  />
                  <input
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addSubject()}
                    placeholder="اسم المادة"
                    style={{ flex: 1, padding: "11px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 14, boxSizing: "border-box" }}
                  />
                </div>
                <p style={{ fontSize: 11, color: COLORS.muted, marginBottom: 10 }}>الصق أي إيموجي في الخانة الصغيرة عشان يبقى شعار المادة (اختياري)</p>
                <label style={{ fontSize: 12, color: COLORS.muted, display: "block", marginBottom: 6 }}>الصف الدراسي</label>
                <select
                  value={newSubjectGrade}
                  onChange={(e) => setNewSubjectGrade(e.target.value)}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 12, boxSizing: "border-box", background: COLORS.card, fontFamily: "'Tajawal', sans-serif" }}
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button onClick={addSubject} style={{ flex: 1, padding: "10px 12px", borderRadius: 9, border: "none", background: COLORS.surface, color: "#fff", fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}>حفظ</button>
                  <button onClick={() => setSubjectFormOpen(false)} style={{ width: 42, borderRadius: 9, border: `1px solid ${COLORS.line}`, background: "transparent", cursor: "pointer" }}><X size={14} /></button>
                </div>
              </div>
            ) : (
              <button onClick={() => setSubjectFormOpen(true)} className="flex items-center justify-center gap-2 w-full" style={{ marginBottom: 18, padding: "13px 14px", borderRadius: 12, border: `1.5px dashed ${COLORS.red}`, background: "transparent", color: COLORS.red, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
                <Plus size={17} /> إضافة مادة جديدة
              </button>
            )}

            {subjects.length === 0 && !subjectFormOpen && (
              <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "34px 20px", color: COLORS.muted }}>
                <Sparkles size={26} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                <p style={{ fontSize: 14 }}>ابدأ بإضافة أول مادة، وبعدين ضيف المحاضرات جواها.</p>
              </div>
            )}

            <div className="flex flex-col" style={{ gap: 14 }}>
              {subjects.map((s) => {
                const isOpen = openSubject === s.id;
                const form = lectureForms[s.id] || {};
                return (
                  <div key={s.id} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 16, overflow: "hidden", borderRight: `4px solid ${COLORS.red}` }}>
                    <button onClick={() => setOpenSubject(isOpen ? null : s.id)} className="flex items-center justify-between w-full" style={{ padding: "16px 18px", background: "transparent", border: "none", cursor: "pointer", textAlign: "right" }}>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center" style={{ width: 40, height: 40, borderRadius: 11, background: COLORS.redSoft }}>
                          {s.icon ? <span style={{ fontSize: 19 }}>{s.icon}</span> : <BookOpen size={18} color={COLORS.red} />}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, color: COLORS.ink, fontSize: 15.5 }}>{s.name}</div>
                          <div className="flex items-center gap-1" style={{ fontSize: 12, color: COLORS.muted }}><Video size={12} /> {s.lectures.length} محاضرة {s.grade ? `· ${s.grade}` : ""}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={(e) => { e.stopPropagation(); deleteSubject(s.id); }} style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}><Trash2 size={15} color={COLORS.muted} /></button>
                        <ChevronDown size={18} color={COLORS.muted} style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }} />
                      </div>
                    </button>

                    {isOpen && (
                      <div style={{ padding: "0 18px 18px" }}>
                        {s.lectures.length > 0 && (
                          <div className="flex flex-col" style={{ gap: 8, marginBottom: 14 }}>
                            {s.lectures.map((l, li) => (
                              <div key={l.id} style={{ background: COLORS.paper, border: `1px solid ${COLORS.line}`, borderRadius: 10, padding: "9px 12px" }}>
                                {editingLecture === l.id ? (
                                  <div>
                                    <input
                                      value={(editForms[l.id] || {}).title ?? l.title}
                                      onChange={(e) => setEditForms((prev) => ({ ...prev, [l.id]: { ...prev[l.id], title: e.target.value } }))}
                                      placeholder="عنوان المحاضرة"
                                      style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: `1px solid ${COLORS.line}`, fontSize: 13, marginBottom: 6, boxSizing: "border-box", background: COLORS.card }}
                                    />
                                    <input
                                      value={(editForms[l.id] || {}).link ?? l.link}
                                      onChange={(e) => setEditForms((prev) => ({ ...prev, [l.id]: { ...prev[l.id], link: e.target.value } }))}
                                      placeholder="لينك الفيديو"
                                      style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: `1px solid ${COLORS.line}`, fontSize: 13, marginBottom: 6, boxSizing: "border-box", background: COLORS.card }}
                                    />
                                    <input
                                      value={(editForms[l.id] || {}).code ?? l.code}
                                      onChange={(e) => setEditForms((prev) => ({ ...prev, [l.id]: { ...prev[l.id], code: e.target.value } }))}
                                      placeholder="كود الفتح"
                                      autoCapitalize="off" autoCorrect="off"
                                      style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: `1px solid ${COLORS.line}`, fontSize: 13, marginBottom: 8, boxSizing: "border-box", background: COLORS.card }}
                                    />
                                    <div className="flex gap-2">
                                      <button onClick={() => editLecture(s.id, l.id)} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "none", background: COLORS.teal, color: "#fff", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>حفظ</button>
                                      <button onClick={() => setEditingLecture(null)} style={{ width: 40, borderRadius: 7, border: `1px solid ${COLORS.line}`, background: COLORS.card, cursor: "pointer" }}><X size={13} /></button>
                                    </div>
                                  </div>
                                ) : (
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className="flex flex-col">
                                      <button onClick={() => moveLecture(s.id, l.id, "up")} disabled={li === 0} style={{ background: "none", border: "none", cursor: li === 0 ? "default" : "pointer", opacity: li === 0 ? 0.3 : 1, padding: 1, lineHeight: 0 }}>
                                        <ChevronDown size={13} color={COLORS.muted} style={{ transform: "rotate(180deg)" }} />
                                      </button>
                                      <button onClick={() => moveLecture(s.id, l.id, "down")} disabled={li === s.lectures.length - 1} style={{ background: "none", border: "none", cursor: li === s.lectures.length - 1 ? "default" : "pointer", opacity: li === s.lectures.length - 1 ? 0.3 : 1, padding: 1, lineHeight: 0 }}>
                                        <ChevronDown size={13} color={COLORS.muted} />
                                      </button>
                                    </div>
                                    <div>
                                      <div style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>{l.title}</div>
                                      <div className="flex items-center gap-1" style={{ fontSize: 11.5, color: COLORS.muted }}><KeyRound size={11} /> {l.code}</div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button onClick={() => setHomeworkPanelOpen(homeworkPanelOpen === l.id ? null : l.id)} style={{ background: "none", border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: "5px 9px", cursor: "pointer", fontSize: 11.5, color: COLORS.ink }}>
                                      الواجب {l.homework ? "✓" : ""}
                                    </button>
                                    <button onClick={() => setQuizPanelOpen(quizPanelOpen === l.id ? null : l.id)} style={{ background: "none", border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: "5px 9px", cursor: "pointer", fontSize: 11.5, color: COLORS.ink }}>
                                      الاختبار ({(l.quiz || []).length})
                                    </button>
                                    <button onClick={() => setEditingLecture(l.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Pencil size={13} color={COLORS.muted} /></button>
                                    <button onClick={() => deleteLecture(s.id, l.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={14} color={COLORS.muted} /></button>
                                  </div>
                                </div>
                                )}

                                {homeworkPanelOpen === l.id && (
                                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${COLORS.line}` }}>
                                    {l.homework ? (
                                      <div>
                                        <img src={l.homework} alt="الواجب" style={{ width: "100%", maxHeight: 200, objectFit: "contain", borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.card, marginBottom: 8 }} />
                                        <button onClick={() => removeHomework(s.id, l.id)} className="flex items-center justify-center gap-1 w-full" style={{ padding: "7px", borderRadius: 7, border: `1px solid ${COLORS.line}`, background: COLORS.card, color: COLORS.red, fontSize: 12, cursor: "pointer" }}>
                                          <Trash2 size={12} /> حذف الواجب
                                        </button>
                                      </div>
                                    ) : (
                                      <label className="flex items-center justify-center gap-2 w-full" style={{ padding: "16px", borderRadius: 9, border: `1.5px dashed ${COLORS.line}`, background: COLORS.card, cursor: "pointer", fontSize: 12.5, color: COLORS.muted }}>
                                        {homeworkUploading === l.id ? (
                                          <Loader2 size={16} className="animate-spin" />
                                        ) : (
                                          <>
                                            <Upload size={15} /> اختار صورة الواجب
                                          </>
                                        )}
                                        <input type="file" accept="image/*" hidden onChange={(e) => { uploadHomework(s.id, l.id, e.target.files[0]); e.target.value = ""; }} />
                                      </label>
                                    )}
                                  </div>
                                )}

                                {quizPanelOpen === l.id && (
                                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${COLORS.line}` }}>
                                    {(l.quiz || []).map((qq, qi) => (
                                      <div key={qq.id} className="flex items-center justify-between" style={{ background: COLORS.card, borderRadius: 8, padding: "7px 10px", marginBottom: 6 }}>
                                        <span style={{ fontSize: 12.5, color: COLORS.ink }}>{qi + 1}. {qq.q}</span>
                                        <button onClick={() => deleteQuizQuestion(s.id, l.id, qq.id)} style={{ background: "none", border: "none", cursor: "pointer" }}><Trash2 size={12} color={COLORS.muted} /></button>
                                      </div>
                                    ))}
                                    <div style={{ background: COLORS.card, borderRadius: 9, padding: 10, marginTop: 6 }}>
                                      <input
                                        value={(quizForms[l.id] || {}).q || ""}
                                        onChange={(e) => setQuizForms((prev) => ({ ...prev, [l.id]: { ...prev[l.id], q: e.target.value } }))}
                                        placeholder="نص السؤال"
                                        style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: `1px solid ${COLORS.line}`, fontSize: 12.5, marginBottom: 6, boxSizing: "border-box" }}
                                      />
                                      {[0, 1, 2, 3].map((i) => (
                                        <div key={i} className="flex items-center gap-2" style={{ marginBottom: 5 }}>
                                          <input
                                            type="radio"
                                            name={`correct-${l.id}`}
                                            checked={((quizForms[l.id] || {}).correct ?? 0) === i}
                                            onChange={() => setQuizForms((prev) => ({ ...prev, [l.id]: { ...prev[l.id], correct: i } }))}
                                          />
                                          <input
                                            value={(quizForms[l.id] || {})[`opt${i}`] || ""}
                                            onChange={(e) => setQuizForms((prev) => ({ ...prev, [l.id]: { ...prev[l.id], [`opt${i}`]: e.target.value } }))}
                                            placeholder={`اختيار ${i + 1}${i === 0 ? " (اختار الدائرة جنب الإجابة الصح)" : ""}`}
                                            style={{ flex: 1, padding: "7px 9px", borderRadius: 7, border: `1px solid ${COLORS.line}`, fontSize: 12, boxSizing: "border-box" }}
                                          />
                                        </div>
                                      ))}
                                      <button onClick={() => addQuizQuestion(s.id, l.id)} className="flex items-center justify-center gap-1 w-full" style={{ padding: "8px", borderRadius: 7, border: "none", background: COLORS.teal, color: "#fff", fontSize: 12.5, fontWeight: 700, cursor: "pointer", marginTop: 4 }}>
                                        <Plus size={13} /> إضافة سؤال
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <div style={{ background: COLORS.paper, borderRadius: 12, padding: 14, border: `1px dashed ${COLORS.line}` }}>
                          <p style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginBottom: 10 }}>إضافة محاضرة</p>
                          <input value={form.title || ""} onChange={(e) => setLectureForms((prev) => ({ ...prev, [s.id]: { ...prev[s.id], title: e.target.value } }))} placeholder="عنوان المحاضرة" style={{ width: "100%", padding: "9px 11px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 7, boxSizing: "border-box", background: COLORS.card }} />
                          <input value={form.link || ""} onChange={(e) => setLectureForms((prev) => ({ ...prev, [s.id]: { ...prev[s.id], link: e.target.value } }))} placeholder="لينك الفيديو (يوتيوب)" style={{ width: "100%", padding: "9px 11px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 7, boxSizing: "border-box", background: COLORS.card }} />
                          <input value={form.code || ""} onChange={(e) => setLectureForms((prev) => ({ ...prev, [s.id]: { ...prev[s.id], code: e.target.value } }))} placeholder="كود فتح المحاضرة" autoCapitalize="off" autoCorrect="off" style={{ width: "100%", padding: "9px 11px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 10, boxSizing: "border-box", background: COLORS.card }} />
                          <button onClick={() => addLecture(s.id)} className="flex items-center justify-center gap-1 w-full" style={{ padding: "10px", borderRadius: 9, border: "none", background: COLORS.teal, color: "#fff", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>
                            {justAdded === s.id ? <Check size={15} /> : <Plus size={15} />} إضافة محاضرة
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            </>
            )}

            {activeTab === "students" && (
              <div>
                <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 14, padding: 16, marginBottom: 18 }}>
                  <p style={{ fontSize: 13, fontWeight: 800, color: COLORS.ink, marginBottom: 12 }}>إضافة طالب جديد</p>
                  <input value={newStudentName} onChange={(e) => setNewStudentName(e.target.value)} placeholder="الاسم" style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 8, boxSizing: "border-box", background: COLORS.paper }} />
                  <input value={newStudentPhone} onChange={(e) => setNewStudentPhone(e.target.value)} placeholder="رقم الموبايل" type="tel" inputMode="numeric" style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 8, boxSizing: "border-box", background: COLORS.paper }} />
                  <input value={newStudentPassword} onChange={(e) => setNewStudentPassword(e.target.value)} placeholder="كلمة السر (6 حروف/أرقام على الأقل)" type="text" autoComplete="off" style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 8, boxSizing: "border-box", background: COLORS.paper }} />
                  <select value={newStudentGrade} onChange={(e) => setNewStudentGrade(e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 10, boxSizing: "border-box", background: COLORS.paper, fontFamily: "'Tajawal', sans-serif" }}>
                    {GRADES.map((g) => (<option key={g} value={g}>{g}</option>))}
                  </select>
                  {newStudentError && <p style={{ color: COLORS.gold, fontSize: 12.5, marginBottom: 8 }}>{newStudentError}</p>}
                  <button onClick={createStudent} disabled={newStudentSaving} className="flex items-center justify-center gap-2 w-full" style={{ padding: "10px", borderRadius: 9, border: "none", background: COLORS.gold, color: "#131316", fontSize: 13.5, fontWeight: 800, cursor: "pointer" }}>
                    {newStudentSaving ? <Loader2 size={15} className="animate-spin" /> : <><Plus size={15} /> إنشاء الحساب</>}
                  </button>
                </div>

                <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>الطلاب المسجلين</span>
                  <span style={{ fontSize: 11, background: COLORS.tealSoft, color: COLORS.ink, padding: "2px 9px", borderRadius: 999, fontWeight: 700 }}>{students.length}</span>
                  {students.length > 0 && (
                    <button onClick={exportStudentsCsv} className="flex items-center gap-1" style={{ marginRight: "auto", background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: "6px 10px", fontSize: 11.5, cursor: "pointer", color: COLORS.ink }}>
                      <Download size={13} /> تصدير CSV
                    </button>
                  )}
                </div>

                {students.length > 0 && (
                  <div className="flex gap-2" style={{ marginBottom: 14 }}>
                    <div style={{ position: "relative", flex: 1 }}>
                      <Search size={15} color={COLORS.muted} style={{ position: "absolute", right: 11, top: 12 }} />
                      <input value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} placeholder="دوّر بالاسم أو رقم الموبايل..." style={{ width: "100%", padding: "10px 34px 10px 12px", borderRadius: 10, border: `1px solid ${COLORS.line}`, fontSize: 13.5, boxSizing: "border-box", background: COLORS.card }} />
                    </div>
                    <select value={studentGradeFilter} onChange={(e) => setStudentGradeFilter(e.target.value)} style={{ padding: "10px 10px", borderRadius: 10, border: `1px solid ${COLORS.line}`, fontSize: 13, background: COLORS.card, fontFamily: "'Tajawal', sans-serif", maxWidth: 140 }}>
                      <option value="الكل">كل الصفوف</option>
                      {GRADES.map((g) => (<option key={g} value={g}>{g}</option>))}
                    </select>
                  </div>
                )}

                {studentsLoading && (
                  <div className="flex items-center justify-center" style={{ padding: 30 }}>
                    <Loader2 size={22} className="animate-spin" color={COLORS.red} />
                  </div>
                )}

                {!studentsLoading && students.length === 0 && (
                  <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "34px 20px", color: COLORS.muted }}>
                    <Users size={26} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                    <p style={{ fontSize: 14 }}>لسه مفيش طلاب سجلوا في المنصة.</p>
                  </div>
                )}

                {!studentsLoading && students.length > 0 && filteredStudents.length === 0 && (
                  <p style={{ fontSize: 13, color: COLORS.muted, marginBottom: 12 }}>مفيش طالب مطابق لبحثك.</p>
                )}

                <div className="flex flex-col" style={{ gap: 10 }}>
                  {filteredStudents.map((st) => (
                    <div key={st.uid} className="flex items-center justify-between" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: "12px 14px", borderRight: `4px solid ${COLORS.teal}` }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.ink }}>{st.name}</div>
                        <div className="flex items-center gap-1" style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>
                          <Phone size={11} /> {st.phone} {st.grade ? `· ${st.grade}` : ""}
                        </div>
                      </div>
                      <button onClick={() => deleteStudent(st.uid)} style={{ background: "none", border: "none", cursor: "pointer" }}>
                        <Trash2 size={15} color={COLORS.muted} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "quizzes" && (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
                  {[
                    { label: "إجمالي الطلاب", value: students.length, color: COLORS.red },
                    { label: "إجمالي المحاضرات", value: subjects.reduce((n, s) => n + (s.lectures ? s.lectures.length : 0), 0), color: COLORS.teal },
                    { label: "واجبات مستنية تصحيح", value: pendingSubmissions, color: COLORS.gold },
                    { label: "طلبات دفع مستنية", value: pendingPayments, color: COLORS.gold },
                  ].map((c) => (
                    <div key={c.label} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: "12px 14px" }}>
                      <div style={{ fontSize: 20, fontWeight: 900, color: c.color }}>{c.value}</div>
                      <div style={{ fontSize: 11.5, color: COLORS.muted, marginTop: 2 }}>{c.label}</div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2" style={{ marginBottom: 12 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>الطلاب حسب الصف</span>
                </div>
                {studentsLoading ? (
                  <div className="flex items-center justify-center" style={{ padding: 20 }}>
                    <Loader2 size={20} className="animate-spin" color={COLORS.red} />
                  </div>
                ) : gradeBreakdown.length === 0 ? (
                  <p style={{ fontSize: 13, color: COLORS.muted, marginBottom: 18 }}>لسه مفيش طلاب مسجلين.</p>
                ) : (
                  <div className="flex flex-col" style={{ gap: 8, marginBottom: 20 }}>
                    {gradeBreakdown.map((g) => (
                      <div key={g.grade} className="flex items-center justify-between" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 10, padding: "9px 14px" }}>
                        <span style={{ fontSize: 13.5, color: COLORS.ink }}>{g.grade}</span>
                        <span style={{ fontSize: 13, fontWeight: 800, color: COLORS.red }}>{g.count} طالب</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2" style={{ marginBottom: 12 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>كام طالب شاف كل محاضرة</span>
                </div>
                {lectureViewCounts.length === 0 ? (
                  <p style={{ fontSize: 13, color: COLORS.muted, marginBottom: 20 }}>محدش علّم أي محاضرة "خلصتها" لسه.</p>
                ) : (
                  <div className="flex flex-col" style={{ gap: 8, marginBottom: 20 }}>
                    {lectureViewCounts.map((row, i) => (
                      <div key={i} className="flex items-center justify-between" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 10, padding: "9px 14px" }}>
                        <div>
                          <div style={{ fontSize: 13.5, color: COLORS.ink, fontWeight: 700 }}>{row.title}</div>
                          <div style={{ fontSize: 11, color: COLORS.muted }}>{row.subject}</div>
                        </div>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: COLORS.teal }}>{row.count} خلّص · {row.unlockCount} فتح</span>
                      </div>
                    ))}
                  </div>
                )}

                {(gradeBreakdown.length > 0 || lectureViewCounts.length > 0) && (
                  <React.Suspense fallback={null}>
                    <StatsCharts gradeBreakdown={gradeBreakdown} lectureViewCounts={lectureViewCounts} />
                  </React.Suspense>
                )}

                <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>نتايج الاختبارات</span>
                  <span style={{ fontSize: 11, background: COLORS.goldSoft, color: COLORS.ink, padding: "2px 9px", borderRadius: 999, fontWeight: 700 }}>{quizResults.length}</span>
                </div>

                {quizResultsLoading && (
                  <div className="flex items-center justify-center" style={{ padding: 30 }}>
                    <Loader2 size={22} className="animate-spin" color={COLORS.red} />
                  </div>
                )}

                {!quizResultsLoading && quizResults.length === 0 && (
                  <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "34px 20px", color: COLORS.muted }}>
                    <ClipboardCheck size={26} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                    <p style={{ fontSize: 14 }}>لسه محدش عمل اختبار.</p>
                  </div>
                )}

                <div className="flex flex-col" style={{ gap: 10 }}>
                  {quizResults.map((r, i) => {
                    const pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
                    const good = pct >= 60;
                    return (
                      <div key={i} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: "12px 14px", borderRight: `4px solid ${good ? COLORS.teal : COLORS.red}` }}>
                        <div className="flex items-center justify-between">
                          <div>
                            <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.ink }}>{r.name}</div>
                            <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>{r.lectureTitle}</div>
                          </div>
                          <div className="text-center">
                            <div style={{ fontSize: 15, fontWeight: 800, color: good ? COLORS.teal : COLORS.red }}>{r.score}/{r.total}</div>
                            <div style={{ fontSize: 10.5, color: COLORS.muted }}>{pct}%</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "homework" && (
              <div>
                <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>المهام اللي محتاجة تصحيح</span>
                  <span style={{ fontSize: 11, background: COLORS.goldSoft, color: COLORS.gold, padding: "2px 9px", borderRadius: 999, fontWeight: 700 }}>{pendingSubmissions}</span>
                </div>

                {submissionsLoading && (
                  <div className="flex items-center justify-center" style={{ padding: 30 }}>
                    <Loader2 size={22} className="animate-spin" color={COLORS.red} />
                  </div>
                )}

                {!submissionsLoading && submissions.length === 0 && (
                  <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "34px 20px", color: COLORS.muted }}>
                    <FileCheck size={26} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                    <p style={{ fontSize: 14 }}>لسه محدش رفع واجب.</p>
                  </div>
                )}

                <div className="flex flex-col" style={{ gap: 12 }}>
                  {submissions.map((row) => {
                    const key = `${row.lectureId}/${row.studentUid}`;
                    const form = gradeForms[key] || {};
                    return (
                      <div key={key} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: 14, borderRight: `4px solid ${row.grading ? COLORS.teal : COLORS.gold}` }}>
                        <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>{row.studentName}</div>
                            <div style={{ fontSize: 11.5, color: COLORS.muted }}>{row.lectureTitle}</div>
                          </div>
                          {row.grading && (
                            <span style={{ fontSize: 11, background: COLORS.tealSoft, color: COLORS.teal, padding: "3px 9px", borderRadius: 999, fontWeight: 700 }}>اتصحح ✓</span>
                          )}
                        </div>

                        {row.imageData && (
                          <button onClick={() => setImagePreview(row.imageData)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", marginBottom: 10 }}>
                            <img src={row.imageData} alt="الواجب" style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 8, border: `1px solid ${COLORS.line}` }} />
                          </button>
                        )}
                        {row.note && <p style={{ fontSize: 12.5, color: COLORS.ink, marginBottom: 10, background: COLORS.paper, padding: "8px 10px", borderRadius: 8 }}>{row.note}</p>}

                        {row.grading ? (
                          <div style={{ fontSize: 12.5, color: COLORS.muted }}>
                            {row.grading.score && <span>الدرجة: {row.grading.score} — </span>}
                            {row.grading.note}
                          </div>
                        ) : (
                          <>
                            <div className="flex gap-2" style={{ marginBottom: 8 }}>
                              <input
                                value={form.score || ""}
                                onChange={(e) => setGradeForms((prev) => ({ ...prev, [key]: { ...prev[key], score: e.target.value } }))}
                                placeholder="الدرجة (اختياري)"
                                style={{ width: 110, padding: "8px 10px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 12.5, background: COLORS.paper, boxSizing: "border-box" }}
                              />
                              <input
                                value={form.note || ""}
                                onChange={(e) => setGradeForms((prev) => ({ ...prev, [key]: { ...prev[key], note: e.target.value } }))}
                                placeholder="ملاحظة للطالب"
                                style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 12.5, background: COLORS.paper, boxSizing: "border-box" }}
                              />
                            </div>
                            <button onClick={() => gradeSubmission(row)} className="flex items-center justify-center gap-1 w-full" style={{ padding: "9px", borderRadius: 8, border: "none", background: COLORS.teal, color: "#0D2018", fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}>
                              <Check size={14} /> تم التصحيح
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "teachers" && currentUid === FOUNDER_UID && (
              <div>
                {teacherRequests.length === 0 && (
                  <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "34px 20px", color: COLORS.muted }}>
                    <UserCheck size={26} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                    <p style={{ fontSize: 14 }}>مفيش طلبات تفعيل مستنية. أي مدرس جديد يسجل هيظهر هنا.</p>
                  </div>
                )}
                <div className="flex flex-col" style={{ gap: 10 }}>
                  {teacherRequests.map((t) => (
                    <div key={t.uid} className="flex items-center justify-between" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: "14px 16px", gap: 10, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: COLORS.ink }}>{t.name}</div>
                        <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 3 }}>{t.subject || ""}{t.createdAt ? ` · سجل ${new Date(t.createdAt).toLocaleDateString("ar-EG")}` : ""}</div>
                      </div>
                      <div className="flex" style={{ gap: 8 }}>
                        <button onClick={() => approveTeacher(t)} style={{ padding: "9px 18px", borderRadius: 9, border: "none", background: `linear-gradient(135deg, ${COLORS.red}, ${COLORS.redDark})`, color: "#191407", fontSize: 13.5, fontWeight: 800, cursor: "pointer" }}>تفعيل</button>
                        <button onClick={() => rejectTeacher(t)} style={{ padding: "9px 14px", borderRadius: 9, border: `1px solid ${COLORS.line}`, background: "transparent", color: COLORS.muted, fontSize: 13, cursor: "pointer" }}>حذف الطلب</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "announce" && (
              <div>
                <div style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 14, padding: 16, marginBottom: 18 }}>
                  <p style={{ fontSize: 13, fontWeight: 800, color: COLORS.ink, marginBottom: 10 }}>إعلان جديد للطلاب</p>
                  <textarea value={newAnnText} onChange={(e) => setNewAnnText(e.target.value)} placeholder="مثال: محاضرة المراجعة نزلت، وبكرة فيه اختبار على الوحدة الأولى" rows={3} style={{ width: "100%", padding: "10px 12px", borderRadius: 9, border: `1px solid ${COLORS.line}`, fontSize: 13.5, marginBottom: 10, boxSizing: "border-box", background: COLORS.paper, resize: "vertical", fontFamily: "'Tajawal', sans-serif" }} />
                  <button onClick={addAnnouncement} disabled={annSaving || !newAnnText.trim()} className="flex items-center justify-center gap-2 w-full" style={{ padding: "10px", borderRadius: 9, border: "none", background: COLORS.gold, color: "#131316", fontSize: 13.5, fontWeight: 800, cursor: "pointer" }}>
                    {annSaving ? <Loader2 size={15} className="animate-spin" /> : <><Megaphone size={15} /> نشر الإعلان</>}
                  </button>
                  <p style={{ fontSize: 11, color: COLORS.muted, marginTop: 8 }}>أحدث إعلان بيظهر للطالب فوق المحاضرات لمدة ٣٠ يوم.</p>
                </div>

                {annLoading && (
                  <div className="flex items-center justify-center" style={{ padding: 30 }}>
                    <Loader2 size={22} className="animate-spin" color={COLORS.red} />
                  </div>
                )}

                {!annLoading && announcements.length === 0 && (
                  <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "34px 20px", color: COLORS.muted }}>
                    <Megaphone size={26} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                    <p style={{ fontSize: 14 }}>لسه مفيش إعلانات منشورة.</p>
                  </div>
                )}

                <div className="flex flex-col" style={{ gap: 10 }}>
                  {announcements.map((a) => (
                    <div key={a.id} className="flex items-center justify-between" style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: "12px 14px", borderRight: `4px solid ${COLORS.gold}` }}>
                      <div>
                        <div style={{ fontSize: 13.5, color: COLORS.ink, lineHeight: 1.7 }}>{a.text}</div>
                        <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 3 }}>{a.at ? new Date(a.at).toLocaleDateString("ar-EG") : ""}</div>
                      </div>
                      <button onClick={() => deleteAnnouncement(a.id)} style={{ background: "none", border: "none", cursor: "pointer", flexShrink: 0 }}>
                        <Trash2 size={15} color={COLORS.muted} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "payments" && (
              <div>
                <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.ink }}>طلبات الدفع</span>
                  <span style={{ fontSize: 11, background: COLORS.goldSoft, color: COLORS.gold, padding: "2px 9px", borderRadius: 999, fontWeight: 700 }}>{pendingPayments}</span>
                </div>

                {paymentsLoading && (
                  <div className="flex items-center justify-center" style={{ padding: 30 }}>
                    <Loader2 size={22} className="animate-spin" color={COLORS.red} />
                  </div>
                )}

                {!paymentsLoading && paymentRequests.length === 0 && (
                  <div className="text-center" style={{ background: COLORS.card, border: `1px dashed ${COLORS.line}`, borderRadius: 16, padding: "34px 20px", color: COLORS.muted }}>
                    <Wallet size={26} color={COLORS.gold} style={{ margin: "0 auto 10px" }} />
                    <p style={{ fontSize: 14 }}>لسه مفيش طلبات دفع.</p>
                  </div>
                )}

                <div className="flex flex-col" style={{ gap: 10 }}>
                  {paymentRequests.map((row) => (
                    <div key={`${row.studentUid}/${row.requestId}`} style={{ background: COLORS.card, border: `1px solid ${COLORS.line}`, borderRadius: 12, padding: 14, borderRight: `4px solid ${row.decision ? (row.decision.status === "approved" ? COLORS.teal : COLORS.red) : COLORS.gold}` }}>
                      <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.ink }}>{row.studentName}</div>
                          <div style={{ fontSize: 11.5, color: COLORS.muted }}>{row.subjectName} · {row.studentPhone}</div>
                        </div>
                        {row.decision && (
                          <span style={{ fontSize: 11, fontWeight: 700, color: row.decision.status === "approved" ? COLORS.teal : COLORS.red }}>
                            {row.decision.status === "approved" ? "اتوافق عليه ✓" : "اترفض"}
                          </span>
                        )}
                      </div>
                      {row.note && <p style={{ fontSize: 12.5, color: COLORS.ink, marginBottom: 10 }}>{row.note}</p>}
                      {!row.decision && (
                        <div className="flex gap-2">
                          <button onClick={() => decidePayment(row, "approved")} className="flex items-center justify-center gap-1" style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", background: COLORS.teal, color: "#0D2018", fontSize: 12.5, fontWeight: 800, cursor: "pointer" }}>
                            <Check size={14} /> قبول
                          </button>
                          <button onClick={() => decidePayment(row, "rejected")} className="flex items-center justify-center gap-1" style={{ flex: 1, padding: "9px", borderRadius: 8, border: `1px solid ${COLORS.line}`, background: "transparent", color: COLORS.muted, fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>
                            <X size={14} /> رفض
                          </button>
                        </div>
                      )}
                      {row.studentPhone && (() => {
                        const subj = subjects.find((x) => x.name === row.subjectName);
                        const codesText = subj ? subj.lectures.map((l) => `• ${l.title}: ${l.code}`).join("\n") : "";
                        const approved = row.decision?.status === "approved";
                        const msg = approved
                          ? `أهلاً ${row.studentName}، تمت الموافقة على طلب فتح مادة ${row.subjectName} في أكاديمية النخبة ✅\nأكواد المحاضرات:\n${codesText}\nافتح المنصة واكتب الكود قدام كل محاضرة.`
                          : `أهلاً ${row.studentName}، بخصوص طلبك لفتح مادة ${row.subjectName} في أكاديمية النخبة:`;
                        const href = `https://wa.me/20${(row.studentPhone || "").replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(msg)}`;
                        return (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1 w-full" style={{ marginTop: 8, padding: "8px", borderRadius: 8, background: COLORS.tealSoft, color: COLORS.teal, fontSize: 12.5, fontWeight: 700, textDecoration: "none" }}>
                            <MessageCircle size={14} /> {approved ? "ابعت الأكواد واتساب" : "مراسلة الطالب واتساب"}
                          </a>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </div>
            )}
            </div>
          </div>
        </>
      )}

      {menuOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 70, display: "flex", justifyContent: "flex-end" }} onClick={() => setMenuOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 260, height: "100%", background: COLORS.card, padding: 18, boxShadow: "-6px 0 20px rgba(0,0,0,0.3)" }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 18 }}>
              <span style={{ fontWeight: 800, fontSize: 14.5, color: COLORS.ink }}>القائمة</span>
              <button onClick={() => setMenuOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} color={COLORS.ink} /></button>
            </div>
            <div className="flex flex-col" style={{ gap: 6 }}>
              {MENU_ITEMS.map((item) => {
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.key}
                    onClick={() => { setActiveTab(item.key); setMenuOpen(false); }}
                    className="flex items-center justify-between"
                    style={{ padding: "11px 12px", borderRadius: 10, border: "none", cursor: "pointer", background: activeTab === item.key ? COLORS.goldSoft : "transparent", color: activeTab === item.key ? COLORS.gold : COLORS.ink, borderRight: activeTab === item.key ? `3px solid ${COLORS.gold}` : "3px solid transparent", fontSize: 13.5, fontWeight: 700 }}
                  >
                    <span className="flex items-center gap-2"><ItemIcon size={16} /> {item.label}</span>
                    {item.badge > 0 && (
                      <span style={{ fontSize: 10.5, background: COLORS.gold, color: "#131316", borderRadius: 999, minWidth: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, padding: "0 4px" }}>{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: 22, background: "#fff", borderRadius: 14, padding: 14, textAlign: "center" }}>
              <QRCodeSVG value={`${window.location.origin}/?t=${currentUid || ""}`} size={150} style={{ margin: "0 auto" }} />
              <p style={{ fontSize: 11.5, color: "#131316", fontWeight: 700, marginTop: 9 }}>امسح الكود وسجل معايا في الأكاديمية</p>
              <p style={{ fontSize: 10, color: "#666666" }}>اطبعه على الملازم والبوسترات</p>
            </div>
          </div>
        </div>
      )}

      {imagePreview && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 80, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setImagePreview(null)}>
          <img src={imagePreview} alt="الواجب" style={{ maxWidth: "100%", maxHeight: "90vh", borderRadius: 10 }} />
        </div>
      )}
    </div>
  );
}
