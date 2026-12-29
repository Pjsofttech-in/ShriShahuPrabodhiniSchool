import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import lazyPage from "./utils/lazyPage.js";

import Home from "./pages/Home.jsx";
const Courses = lazyPage(() => import("./pages/Courses.jsx"));
const CourseDetails = lazyPage(() => import("./pages/CourseDetails.jsx"));
const Features = lazyPage(() => import("./pages/Features.jsx"));
const Awards = lazyPage(() => import("./pages/Awards.jsx"));
const Toppers = lazyPage(() => import("./pages/Toppers.jsx"));
const Gallery = lazyPage(() => import("./pages/Gallery.jsx"));
const Faculties = lazyPage(() => import("./pages/Faculties.jsx"));
const Testimonials = lazyPage(() => import("./pages/Testimonials.jsx"));
const ContactUs = lazyPage(() => import("./pages/ContactUs.jsx"));
const AboutUs = lazyPage(() => import("./pages/AboutUs.jsx"));
const VisionMission = lazyPage(() => import("./pages/VisionMission.jsx"));
const Download = lazyPage(() => import("./pages/Download.jsx"));
const PrivacyPolicy = lazyPage(() => import("./pages/PrivacyPolicy.jsx"));
const RefundPolicy = lazyPage(() => import("./pages/RefundPolicy.jsx"));
const TermsAndConditions = lazyPage(() => import("./pages/TermsAndConditions.jsx"));
const StudentRegistration = lazyPage(() => import("./pages/StudentRegistration.jsx"));
const NotFound = lazyPage(() => import("./pages/NotFound.jsx"));
const Login = lazyPage(() => import("./pages/Login.jsx"));
const StaffLogin = lazyPage(() => import("./pages/StaffLogin.jsx"));
const ForgotPassword = lazyPage(() => import("./pages/ForgotPassword.jsx"));

const ExamInformation = lazyPage(() => import("./pages/sankalp/ExamInformation.jsx"));
const Ebook = lazyPage(() => import("./pages/sankalp/Ebook.jsx"));
const Syllabus = lazyPage(() => import("./pages/sankalp/Syllabus.jsx"));
const AnswerKey = lazyPage(() => import("./pages/sankalp/AnswerKey.jsx"));
const ResultCheck = lazyPage(() => import("./pages/sankalp/ResultCheck.jsx"));
const ResultsPDF = lazyPage(() => import("./pages/sankalp/ResultsPDF.jsx"));
const TestSeries = lazyPage(() => import("./pages/sankalp/TestSeries.jsx"));
const TestSeriesDetail = lazyPage(() => import("./pages/sankalp/TestSeriesDetail.jsx"));
const StartExam = lazyPage(() => import("./pages/sankalp/StartExam.jsx"));
const ExamPlayer = lazyPage(() => import("./pages/sankalp/ExamPlayer.jsx"));

const AdminDashboard = lazyPage(() => import("./pages/dashboards/AdminDashboard.jsx"));
const CoordinatorDashboard = lazyPage(() => import("./pages/dashboards/CoordinatorDashboard.jsx"));
const StudentDashboard = lazyPage(() => import("./pages/dashboards/StudentDashboard.jsx"));
const Notification = lazyPage(() => import("./components/Notification.jsx"));

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/home" element={<Home />} />

              <Route path="/sankalp/exam-information" element={<ExamInformation />} />
              <Route path="/sankalp/ebook" element={<Ebook />} />
              <Route path="/sankalp/syllabus" element={<Syllabus />} />
              <Route path="/sankalp/answer-key" element={<AnswerKey />} />
              <Route path="/sankalp/result-check" element={<ResultCheck />} />
              <Route path="/sankalp/results-pdf" element={<ResultsPDF />} />
              <Route path="/sankalp/test-series" element={<TestSeries />} />
              <Route path="/sankalp/test-series/:id" element={<TestSeriesDetail />} />
              <Route path="/exam/:id/start" element={<ProtectedRoute role="student"><StartExam /></ProtectedRoute>} />
              <Route path="/exam/:id" element={<ProtectedRoute role="student"><ExamPlayer /></ProtectedRoute>} />

              <Route path="/courses" element={<Courses />} />
              <Route path="/courses/:id" element={<CourseDetails />} />
              <Route path="/features" element={<Features />} />
              <Route path="/awards" element={<Awards />} />
              <Route path="/toppers" element={<Toppers />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/faculties" element={<Faculties />} />
              <Route path="/testimonials" element={<Testimonials />} />

              <Route path="/contact-us" element={<ContactUs />} />
              <Route path="/about-us" element={<AboutUs />} />
              <Route path="/vision-mission" element={<VisionMission />} />
              <Route path="/download" element={<Download />} />
              <Route path="/notifications" element={<Notification />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/refund-policy" element={<RefundPolicy />} />
              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />

              <Route path="/register" element={<StudentRegistration />} />
              <Route path="/login" element={<Login />} />
              <Route path="/staff-login" element={<StaffLogin />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              <Route
                path="/admin/dashboard"
                element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>}
              />
              <Route
                path="/coordinator/dashboard"
                element={<ProtectedRoute role="coordinator"><CoordinatorDashboard /></ProtectedRoute>}
              />
              <Route path="/student" element={<Navigate to="/student/profile" replace />} />
              <Route
                path="/student/dashboard"
                element={<ProtectedRoute role="student"><StudentDashboard defaultTab="profile" /></ProtectedRoute>}
              />
              <Route
                path="/student/profile"
                element={<ProtectedRoute role="student"><StudentDashboard defaultTab="profile" /></ProtectedRoute>}
              />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
