# PeopleSphere — Enterprise Human Resource Management System (HRMS)

An enterprise-grade, full-stack Human Resource Management System built with **Java 21**, **Spring Boot 4**, **Spring Security + JWT**, **Oracle Database**, and **React 19 + TypeScript + Tailwind CSS**.

NexusHR transforms a foundational backend employee directory into a cohesive commercial SaaS HR platform featuring workforce analytics, employee lifecycle management, department administration, attendance check-in/out tracking, leave workflows, internal payroll calculations, persistent notifications, and granular Role-Based Access Control (RBAC).

---

## Business Problem & Objectives

Growing organizations often rely on fragmented spreadsheets or disconnected tools to track employee records, departmental headcount, attendance logs, leave approvals, and monthly compensation. This creates security risks (unrestricted salary visibility), manual approval bottlenecks, and stale reporting.

**Project Objectives:**
- Deliver a **secure, multi-role HRMS** enforcing strict backend authorization (`ADMIN`, `HR`, `EMPLOYEE`).
- Provide **real-time workforce analytics** driven strictly by persisted database records.
- Implement **end-to-end HR workflows** (Employee Onboarding, Department Protection, Attendance Timecards, Leave Balances & Approvals, Internal Payslips, and Persistent Notifications).
- Maintain **Oracle Database compatibility** with clean DTO boundaries, Bean Validation, centralized exception handling, and zero hardcoded secrets.

---

## Key Features

### Core Workforce & Organization
- **Executive Dashboard:** Real-time KPIs (total employees, active workforce, departments, new joiners this month, employees on leave, pending leave approvals) and interactive Recharts visualizations (6-month hiring & headcount trajectory, department distribution, employment status mix, 7-day attendance overview).
- **Employee Directory:** Server-side search across name, email, code, and designation; multi-criteria filtering (department, designation, status, joining date range); column sorting; pagination with configurable page sizes; CSV export; and full employee profile views.
- **Department Management:** Create, edit, and explore departments with live employee counts and average salary metrics (ADMIN/HR only). Enforces referential safety by preventing deletion of departments with active employees.

### Operational HR Modules
- **Attendance Management:** Daily check-in / check-out console with duplicate check-in prevention, automatic late arrival detection (after 09:30 AM), working hours calculation, half-day classification, and monthly attendance summaries.
- **Leave Management:** Leave applications across 6 policy types (`ANNUAL`, `SICK`, `CASUAL`, `MATERNITY`, `PATERNITY`, `UNPAID`), overlap detection, annual balance validation, and HR/Admin approve/reject workflows with review comments.
- **Payroll & Payslips (Internal Calculation System):** Individual and batch monthly payroll generation calculating gross and net pay (`basicSalary + allowances + bonus - deductions`), payment status tracking (`DRAFT`, `PROCESSED`, `PAID`), printable payslip statements, and strict self-service isolation so employees only view their own payslips.
- **Notification Center:** Persistent database notifications triggered by employee onboarding, leave submissions, leave decisions, and payslip generation.

### Security & Engineering Quality
- **JWT Stateless Authentication & BCrypt Hashing:** Signed HMAC-SHA256 tokens with externalized secret configuration.
- **Granular RBAC:** Method-level (`@PreAuthorize`) and URL-level enforcement plus service-layer ownership checks (`EMPLOYEE` can only view their own profile, attendance, leaves, and payslips).
- **Centralized Error Handling:** `@RestControllerAdvice` returning structured `ApiErrorResponse` JSON with HTTP status codes (`400`, `401`, `403`, `404`, `409`) and field-level validation errors.
- **OpenAPI / Swagger UI:** Interactive API explorer at `/swagger-ui.html`.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 4.1.0, Spring WebMVC, Spring Data JPA, Hibernate ORM 7, Spring Security, JJWT 0.12.6, Bean Validation, SpringDoc OpenAPI 3 |
| **Database** | Oracle Database (`ojdbc11`), H2 (Oracle compatibility mode for isolated test suites) |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Router, Axios, React Hook Form, Zod, Recharts, Lucide React |
| **Testing & Tooling** | JUnit 5, Spring MockMvc, Vitest, React Testing Library, Maven Wrapper, Docker & Docker Compose |

---

## System Architecture

```mermaid
flowchart LR
    Client["React 19 + TypeScript SPA<br/>(Vite / Nginx)"] -->|HTTPS + Bearer JWT| Security["Spring Security Filter Chain<br/>(JwtAuthenticationFilter + RBAC)"]
    Security --> Controllers["REST Controllers<br/>(Auth, Dashboard, Employees, Departments,<br/>Attendance, Leaves, Payroll, Notifications, Users)"]
    Controllers --> Services["Transactional Service Layer<br/>(Business Rules, Validation, Mapping)"]
    Services --> Repositories["Spring Data JPA Repositories<br/>(Specifications, EntityGraphs, Projections)"]
    Repositories --> Oracle[("Oracle Database<br/>(Tables & Sequences)")]
```

---

## Database Design & Entity Relationship Diagram

All JPA entities map cleanly to Oracle tables with explicit sequence generators (`ALLOCATION_SIZE = 1`), `NUMBER(12,2)` (`BigDecimal`) for monetary fields, unique constraints, and performance indexes.

```mermaid
erDiagram
    USERS ||--o| EMPLOYEE : "links (optional)"
    DEPARTMENT ||--o{ EMPLOYEE : "contains"
    EMPLOYEE ||--o{ ATTENDANCE : "logs"
    EMPLOYEE ||--o{ LEAVE_REQUEST : "submits"
    EMPLOYEE ||--o{ PAYROLL_RECORD : "receives"
    USERS ||--o{ NOTIFICATION : "receives"

    USERS {
        NUMBER USER_ID PK
        VARCHAR USERNAME UK
        VARCHAR FULL_NAME
        VARCHAR EMAIL UK
        VARCHAR PASSWORD
        VARCHAR ROLE
        NUMBER ENABLED
    }

    DEPARTMENT {
        NUMBER DEPARTMENT_ID PK
        VARCHAR DEPARTMENT_NAME UK
        VARCHAR DEPARTMENT_CODE
        VARCHAR LOCATION
        VARCHAR DESCRIPTION
    }

    EMPLOYEE {
        NUMBER EMPLOYEE_ID PK
        VARCHAR EMPLOYEE_CODE UK
        VARCHAR FIRST_NAME
        VARCHAR LAST_NAME
        VARCHAR EMAIL UK
        VARCHAR PHONE
        VARCHAR DESIGNATION
        DATE JOINING_DATE
        NUMBER SALARY
        VARCHAR EMPLOYMENT_STATUS
        VARCHAR EMPLOYMENT_TYPE
        NUMBER DEPARTMENT_ID FK
        NUMBER USER_ID FK
    }

    ATTENDANCE {
        NUMBER ATTENDANCE_ID PK
        NUMBER EMPLOYEE_ID FK
        DATE WORK_DATE
        TIMESTAMP CHECK_IN_TIME
        TIMESTAMP CHECK_OUT_TIME
        NUMBER WORK_HOURS
        VARCHAR STATUS
    }

    LEAVE_REQUEST {
        NUMBER LEAVE_ID PK
        NUMBER EMPLOYEE_ID FK
        VARCHAR LEAVE_TYPE
        DATE START_DATE
        DATE END_DATE
        NUMBER TOTAL_DAYS
        VARCHAR STATUS
        VARCHAR REVIEWED_BY
    }

    PAYROLL_RECORD {
        NUMBER PAYROLL_ID PK
        NUMBER EMPLOYEE_ID FK
        NUMBER PAY_YEAR
        NUMBER PAY_MONTH
        NUMBER BASIC_SALARY
        NUMBER ALLOWANCES
        NUMBER BONUS
        NUMBER DEDUCTIONS
        NUMBER GROSS_SALARY
        NUMBER NET_SALARY
        VARCHAR STATUS
    }

    NOTIFICATION {
        NUMBER NOTIFICATION_ID PK
        NUMBER USER_ID FK
        VARCHAR TARGET_ROLE
        VARCHAR TYPE
        VARCHAR TITLE
        VARCHAR MESSAGE
        NUMBER IS_READ
    }
```

---

## Project Structure

```text
Employee_Management_System/
├── src/main/java/com/employeemanagement/
│   ├── config/             # SecurityConfig, JwtAuthenticationFilter, OpenApiConfig, DataInitializer
│   ├── controller/         # REST API controllers (Auth, Dashboard, Employees, Departments, HR modules)
│   ├── dto/                # Validated request/response DTOs & PageResponse<T>
│   ├── entity/             # JPA entities + entity/enums/*
│   ├── exception/          # Custom exceptions + GlobalExceptionHandler + ApiErrorResponse
│   ├── repository/         # Spring Data JPA repositories & projections
│   ├── security/           # UserPrincipal, SecurityUtils, 401/403 JSON handlers
│   └── service/            # Transactional business services
├── src/main/resources/
│   ├── application.properties
│   └── application-prod.properties
├── src/test/               # Integration tests (Auth, RBAC, CRUD, HR workflows)
├── frontend/
│   ├── src/
│   │   ├── components/     # common/, layout/, employees/, departments/
│   │   ├── context/        # AuthContext, ToastContext
│   │   ├── pages/          # auth/, dashboard/, employees/, departments/, attendance/, leaves/, payroll/, settings/
│   │   ├── services/       # Axios client & typed API modules
│   │   ├── test/           # Vitest + React Testing Library specs
│   │   ├── types/          # TypeScript interfaces & domain types
│   │   └── utils/          # Formatters & API error helpers
│   ├── Dockerfile
│   └── nginx.conf
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── pom.xml
```

---

## Role-Based Access Control (RBAC)

| Capability | ADMIN | HR | EMPLOYEE |
| :--- | :---: | :---: | :---: |
| Dashboard Analytics | Full Org + Payroll | Full Org + Payroll | Org Counts + Personal |
| Employee Directory (List, Search, Create, Edit, Delete, CSV Export) | Yes | Yes | No |
| Own Employee Profile (`/api/employees/me`) | Yes | Yes | Yes |
| Departments (View) | Yes | Yes | Yes |
| Departments (Create, Edit, Delete) | Yes | Yes | No |
| Attendance (Check-in / Check-out / Own History) | Yes | Yes | Yes |
| Attendance (All Employees History) | Yes | Yes | No |
| Leave Requests (Apply / Cancel Own) | Yes | Yes | Yes |
| Leave Requests (Approve / Reject) | Yes | Yes | No |
| Payroll (View Own Payslips) | Yes | Yes | Yes |
| Payroll (Create, Batch Run, Mark Paid, View All) | Yes | Yes | No |
| User Role & Account Management (`/api/users`) | Yes | No | No |

---

## REST API Reference

Interactive Swagger documentation is available locally at `http://localhost:8080/swagger-ui.html`.

| Module | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Register a new `EMPLOYEE` account |
| **Auth** | `POST` | `/api/auth/login` | Authenticate and receive JWT token |
| **Auth** | `GET` | `/api/auth/me` | Fetch current authenticated user |
| **Dashboard** | `GET` | `/api/dashboard/summary` | KPIs, distributions, hiring trends, activity |
| **Employees** | `GET` | `/api/employees/search` | Search, filter, sort, and paginate employees |
| **Employees** | `GET` | `/api/employees/{id}` | Get employee by ID (self or HR/Admin) |
| **Employees** | `GET` | `/api/employees/me` | Get linked employee profile for caller |
| **Employees** | `POST` | `/api/employees` | Create a new employee |
| **Employees** | `PUT` | `/api/employees/{id}` | Update an employee |
| **Employees** | `DELETE` | `/api/employees/{id}` | Delete an employee |
| **Employees** | `GET` | `/api/employees/export` | Download employee directory CSV |
| **Departments** | `GET` | `/api/departments` | List departments with live headcounts |
| **Departments** | `GET` | `/api/departments/{id}` | Department detail with assigned members |
| **Departments** | `POST` / `PUT` / `DELETE` | `/api/departments/{id}` | Create, update, or delete empty department |
| **Attendance** | `POST` | `/api/attendance/check-in` | Daily check-in |
| **Attendance** | `POST` | `/api/attendance/check-out` | Daily check-out & work hours calculation |
| **Attendance** | `GET` | `/api/attendance` | Paginated attendance log |
| **Attendance** | `GET` | `/api/attendance/summary` | Monthly attendance summary |
| **Leaves** | `POST` | `/api/leaves` | Submit leave application |
| **Leaves** | `GET` | `/api/leaves` | List leave requests |
| **Leaves** | `GET` | `/api/leaves/balances` | Annual leave balance by type |
| **Leaves** | `PUT` | `/api/leaves/{id}/approve` \| `reject` \| `cancel` | Workflow state transitions |
| **Payroll** | `POST` | `/api/payroll` | Create individual payslip |
| **Payroll** | `POST` | `/api/payroll/generate-batch` | Generate monthly payroll batch |
| **Payroll** | `PUT` | `/api/payroll/{id}/status` | Update payroll status (`PAID`) |
| **Payroll** | `GET` | `/api/payroll` | List payroll records (scoped by role) |
| **Notifications** | `GET` | `/api/notifications` | List relevant notifications |
| **Notifications** | `PUT` | `/api/notifications/{id}/read` \| `read-all` | Mark notifications as read |
| **Users** | `GET` / `PUT` | `/api/users/{id}/role` \| `status` | Admin user & role management |

---

## Getting Started

### 1. Environment Configuration
Copy `.env.example` to `.env` and populate your Oracle database credentials and Base64-encoded JWT secret:

```bash
cp .env.example .env
```

Generate a strong Base64 JWT secret:
```bash
openssl rand -base64 48
```

### 2. Database Setup (Oracle)
Ensure your Oracle instance (e.g., `localhost:1521:orcl`) is running and the configured schema user has `CREATE TABLE`, `CREATE SEQUENCE`, and `UNLIMITED TABLESPACE` privileges. Existing tables and records are preserved.

### 3. Run the Backend
```bash
./mvnw spring-boot:run
```
API runs at `http://localhost:8080`, health check at `http://localhost:8080/actuator/health`, and Swagger UI at `http://localhost:8080/swagger-ui.html`.

### 4. Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080`.

### 5. Docker Deployment (Production)
```bash
docker compose up --build -d
```

---

## Testing

### Backend Integration & Security Suite (Isolated H2 Oracle-Mode)
```bash
./mvnw test
```

### Frontend Unit & Component Suite (Vitest + React Testing Library)
```bash
cd frontend
npm test
```

---

## Application Screenshots

> Place real captured screenshots in `docs/screenshots/` before publishing to GitHub.

| View | Preview |
| :--- | :--- |
| **Executive Dashboard** | `![Dashboard](docs/screenshots/dashboard.png)` |
| **Employee Directory** | `![Employees](docs/screenshots/employees.png)` |
| **Employee Profile** | `![Employee Detail](docs/screenshots/employee-detail.png)` |
| **Leave & Attendance** | `![Attendance & Leaves](docs/screenshots/attendance-leaves.png)` |
| **Payroll & Payslips** | `![Payroll](docs/screenshots/payroll.png)` |

---

## Future Enhancements
- Flyway / Liquibase versioned DDL migration scripts for multi-environment enterprise rollouts
- Refresh token rotation with server-side session revocation list
- Document attachments for employee onboarding and leave medical certificates
- Automated PDF payslip export via OpenPDF / JasperReports
