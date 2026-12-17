import { Navigate } from 'react-router-dom';
import AdminBlogForm from "../../component/Blog/AdminBlogForm";
import ProjectList from "../../component/Project/AdminProject/ProjectList";
import { base_url } from "../../layout/Title";
import TaskReport from "../../pages/Dashboard/Dashboard/Chart";
import Account_management from "../../pages/Eployee/Accounts/Account_management";
import BlogManagement from "../../pages/Eployee/Blog_Management/BlogManagement";
import Appointments from "../../pages/Eployee/Client_meeting/Appointments";
import Meeting_details from "../../pages/Eployee/Client_meeting/Meeting_details";
import Contact_management from "../../pages/Eployee/Contact/Contact_management";
import SubscribersTable from "../../pages/Eployee/Contact/Subcriber_management";
import EmployeeManagement from "../../pages/Eployee/EmployeeManagement/EmployeeManagement";
import Invoice from "../../pages/Eployee/Invoice/Invoice";
import MyPayslips from "../../pages/Eployee/Invoice/MyPayslips";
import MyAttendance from "../../pages/Eployee/Attendance/MyAttendance";
import AttendanceAdmin from "../../pages/Eployee/Attendance/AttendanceAdmin";
import WebMail from "../../pages/Eployee/Mail/Mail";
import SendNotification from "../../pages/Eployee/Notification/SendNotification";
import WhatsAppInbox from "../../pages/Eployee/WhatsApp/WhatsAppInbox";
import SocialHandle from "../../pages/Eployee/Social/SocialHandle";
import Issue from "../../pages/Eployee/Issue/AddNewIssue";
import IssueList from "../../pages/Eployee/Issue/IsueList";
import Apply_List from "../../pages/Eployee/JobPost/ApplyList";
import JobManagement from "../../pages/Eployee/JobPost/JobManagement";
import MeetingManagement from "../../pages/Eployee/Meeting/MeetingManagement";
import Notice from "../../pages/Eployee/Notice/Notice";
import Notice_list from "../../pages/Eployee/Notice/Notice_list";
import Notice_View from "../../pages/Eployee/Notice/Notice_View";
import AddProject from "../../pages/Eployee/Project/AddProject";
import ProjectManagement from "../../pages/Eployee/Project/ProjectManagement";
import Task from "../../pages/Eployee/Task/Task";
import Sales from "../../pages/Eployee/Sales/Sales";
// import UploadNotice from "../../pages/Eployee/UplodNotice/UploadNotice";


export const dashboardRouter = [
      {
            path: 'home',
            element: <TaskReport />
      },
      {
            path: "issue-submit",
            element: <IssueList />
      },
      {
            path: "issue-submit/new",
            element: <Issue />
      },

      {
            path: "notice",
            element: <Notice_list />
      },
      {
            path: "notice/new",
            element: <Notice />
      },
      {
            path: 'notice/:id',
            element: <Notice_View />,
            loader: async ({ params }) => {
                  const id = params.id
                  return fetch(`${base_url}/notice/get-notice-by-id?notice_id=${id}`)
            }
      },
      {
            path: "meeting_management",
            element: <MeetingManagement />
      },
      {
            path: "client_meetings",
            element: <Appointments />
      },
      {
            path: "meeting_management/new",
            element: <Navigate to="/dashboard/meeting_management" state={{ new: true }} replace />
      },
      {
            path: "project_list",
            element: <ProjectList />
      },
      {
            path: "blog-management",
            element: <BlogManagement />
      },
      {
            path: "blog-management/new",
            element: <AdminBlogForm />
      },
      {
            path: "blog-management/edit/:url",
            element: <AdminBlogForm />
      },
      {
            path: "project-management",
            element: <ProjectManagement />
      },
      {
            path: "project-management/new",
            element: <AddProject />
      },
      {
            path: "project-management/edit/:url",
            element: <AddProject />
      },
      {
            path: "sales",
            element: <Sales />
      },
      {
            path: "your-task",
            element: <Task />
      },
      {
            path: "job-management",
            element: <JobManagement />
      },
      {
            path: "job-management/new",
            element: <JobManagement key="new" openNew />
      },
      {
            path: "job-management/apply_list",
            element: <Apply_List />
      },
      {
            path: "contact-management",
            element: <Contact_management />
      },
      {
            path: "subscribers",
            element: <SubscribersTable />
      },
      {
            path: "account",
            element: <Account_management />
      },
      {
            path: "employee-management",
            element: <EmployeeManagement />

      },
      {
            path: "client-meeting/details",
            element: <Meeting_details />
      },
      {
            path: "invoice",
            element: <Invoice />
      },
      {
            path: "my-payslips",
            element: <MyPayslips />
      },
      {
            path: "attendance",
            element: <MyAttendance />
      },
      {
            path: "attendance-management",
            element: <AttendanceAdmin />
      },
      {
            path: "social-handle",
            element: <SocialHandle />
      },
      {
            path: "send-notification",
            element: <SendNotification />
      },
      {
            path: "whatsapp",
            element: <WhatsAppInbox />
      },
      {
            path: "mail",
            element: <WebMail />
      }

]
