import React from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

const axisStyle = { fontSize: 10, fill: "#B0A894", fontFamily: "'Tajawal', sans-serif" };
const tooltipStyle = { background: "#1C1C21", border: "1px solid #34343C", borderRadius: 10, color: "#F4EFE6", fontFamily: "'Tajawal', sans-serif", fontSize: 12 };

export default function StatsCharts({ gradeBreakdown, lectureViewCounts }) {
  const gradeData = (gradeBreakdown || []).map((g) => ({ name: g.grade, طلاب: g.count }));
  const lectureData = (lectureViewCounts || [])
    .slice(0, 8)
    .map((r) => ({ name: r.title.length > 16 ? `${r.title.slice(0, 16)}…` : r.title, فتح: r.unlockCount, خلّص: r.count }));

  return (
    <div dir="ltr" style={{ marginBottom: 20 }}>
      {gradeData.length > 0 && (
        <div style={{ background: "#1C1C21", border: "1px solid #34343C", borderRadius: 14, padding: 14, marginBottom: 12 }}>
          <p dir="rtl" style={{ fontSize: 12.5, fontWeight: 700, color: "#F4EFE6", marginBottom: 10 }}>الطلاب حسب الصف</p>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={gradeData}>
              <CartesianGrid stroke="#34343C" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={axisStyle} interval={0} angle={-18} textAnchor="end" height={54} />
              <YAxis tick={axisStyle} allowDecimals={false} width={30} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(139,92,246,0.08)" }} />
              <Bar dataKey="طلاب" fill="#D9A404" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {lectureData.length > 0 && (
        <div style={{ background: "#1C1C21", border: "1px solid #34343C", borderRadius: 14, padding: 14 }}>
          <p dir="rtl" style={{ fontSize: 12.5, fontWeight: 700, color: "#F4EFE6", marginBottom: 10 }}>أكتر المحاضرات تفاعلًا (فتح / تخليص)</p>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={lectureData}>
              <CartesianGrid stroke="#34343C" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={axisStyle} interval={0} angle={-18} textAnchor="end" height={54} />
              <YAxis tick={axisStyle} allowDecimals={false} width={30} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(139,92,246,0.08)" }} />
              <Legend wrapperStyle={{ fontFamily: "'Tajawal', sans-serif", fontSize: 12 }} />
              <Bar dataKey="فتح" fill="#E8B93C" radius={[6, 6, 0, 0]} />
              <Bar dataKey="خلّص" fill="#3BA273" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
