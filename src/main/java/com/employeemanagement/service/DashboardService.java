package com.employeemanagement.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.dto.DashboardSummaryResponse;
import com.employeemanagement.dto.DashboardSummaryResponse.ActivityItem;
import com.employeemanagement.dto.DashboardSummaryResponse.AttendanceDaySummaryItem;
import com.employeemanagement.dto.DashboardSummaryResponse.DepartmentDistributionItem;
import com.employeemanagement.dto.DashboardSummaryResponse.MonthlyTrendItem;
import com.employeemanagement.dto.DashboardSummaryResponse.StatusDistributionItem;
import com.employeemanagement.dto.EmployeeResponse;
import com.employeemanagement.dto.LeaveResponse;
import com.employeemanagement.entity.Attendance;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.enums.AttendanceStatus;
import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.LeaveStatus;
import com.employeemanagement.repository.AttendanceRepository;
import com.employeemanagement.repository.DepartmentRepository;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.LeaveRequestRepository;
import com.employeemanagement.security.UserPrincipal;

@Service
public class DashboardService {

    private static final DateTimeFormatter MONTH_LABEL_FMT = DateTimeFormatter.ofPattern("MMM yy");
    private static final DateTimeFormatter DAY_LABEL_FMT = DateTimeFormatter.ofPattern("MMM dd");

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final AttendanceRepository attendanceRepository;

    public DashboardService(
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            LeaveRequestRepository leaveRequestRepository,
            AttendanceRepository attendanceRepository) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.leaveRequestRepository = leaveRequestRepository;
        this.attendanceRepository = attendanceRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary(UserPrincipal principal) {
        boolean isAdminOrHr = principal.isAdminOrHr();
        LocalDate today = LocalDate.now();
        YearMonth currentMonth = YearMonth.from(today);

        long totalEmployees = employeeRepository.count();
        long totalDepartments = departmentRepository.count();

        Map<EmploymentStatus, Long> statusCounts = new LinkedHashMap<>();
        for (EmploymentStatus s : EmploymentStatus.values()) {
            statusCounts.put(s, 0L);
        }
        for (Object[] row : employeeRepository.countGroupByEmploymentStatus()) {
            EmploymentStatus status = (EmploymentStatus) row[0];
            Long count = (Long) row[1];
            statusCounts.put(status, statusCounts.getOrDefault(status, 0L) + count);
        }

        long activeEmployees = statusCounts.getOrDefault(EmploymentStatus.ACTIVE, 0L);
        long onApprovedLeaveToday = leaveRequestRepository.countEmployeesCurrentlyOnApprovedLeave(today);
        long employeesOnLeave = Math.max(
                statusCounts.getOrDefault(EmploymentStatus.ON_LEAVE, 0L),
                onApprovedLeaveToday);

        long newJoinersThisMonth = employeeRepository.countByJoiningDateBetween(
                currentMonth.atDay(1),
                currentMonth.atEndOfMonth());

        long pendingLeaveRequests = leaveRequestRepository.countByStatus(LeaveStatus.PENDING);
        long checkedInToday = attendanceRepository.countByWorkDate(today);

        List<DepartmentDistributionItem> departmentDistribution = departmentRepository.findAllSummaries()
                .stream()
                .map(p -> DepartmentDistributionItem.builder()
                        .departmentId(p.getDepartmentId())
                        .departmentName(p.getDepartmentName())
                        .count(p.getEmployeeCount() != null ? p.getEmployeeCount() : 0L)
                        .build())
                .toList();

        List<StatusDistributionItem> statusDistribution = statusCounts.entrySet().stream()
                .filter(e -> e.getValue() > 0)
                .map(e -> StatusDistributionItem.builder()
                        .status(e.getKey().name())
                        .count(e.getValue())
                        .build())
                .toList();

        List<MonthlyTrendItem> monthlyHiringTrends = buildMonthlyHiringTrends(currentMonth, totalEmployees);
        List<AttendanceDaySummaryItem> attendanceOverview = buildAttendanceOverview(today);

        BigDecimal totalMonthlyPayroll = null;
        List<EmployeeResponse> recentEmployees = List.of();
        List<LeaveResponse> recentPendingLeaves = List.of();
        List<ActivityItem> recentActivity = new ArrayList<>();

        if (isAdminOrHr) {
            List<Employee> allEmployees = employeeRepository.findAll();
            totalMonthlyPayroll = allEmployees.stream()
                    .filter(e -> e.getEmploymentStatus() != EmploymentStatus.INACTIVE)
                    .map(Employee::getSalary)
                    .filter(s -> s != null)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            recentEmployees = employeeRepository.findTop6ByOrderByCreatedAtDesc().stream()
                    .map(emp -> EmployeeService.toResponse(emp, true))
                    .toList();

            recentPendingLeaves = leaveRequestRepository
                    .findTop5ByStatusOrderByCreatedAtDesc(LeaveStatus.PENDING)
                    .stream()
                    .map(LeaveService::toResponse)
                    .toList();

            for (EmployeeResponse emp : recentEmployees) {
                if (emp.getCreatedAt() != null) {
                    recentActivity.add(ActivityItem.builder()
                            .type("EMPLOYEE_JOINED")
                            .title(emp.getFullName() + " added to directory")
                            .description(emp.getDesignation() + " • " + emp.getDepartmentName())
                            .timestamp(emp.getCreatedAt())
                            .build());
                }
            }
            for (LeaveResponse leave : recentPendingLeaves) {
                if (leave.getCreatedAt() != null) {
                    recentActivity.add(ActivityItem.builder()
                            .type("LEAVE_PENDING")
                            .title(leave.getEmployeeName() + " requested " + leave.getLeaveType() + " leave")
                            .description(leave.getTotalDays() + " day(s) starting " + leave.getStartDate())
                            .timestamp(leave.getCreatedAt())
                            .build());
                }
            }
            recentActivity.sort((a, b) -> b.getTimestamp().compareTo(a.getTimestamp()));
            if (recentActivity.size() > 8) {
                recentActivity = recentActivity.subList(0, 8);
            }
        }

        return DashboardSummaryResponse.builder()
                .totalEmployees(totalEmployees)
                .activeEmployees(activeEmployees)
                .totalDepartments(totalDepartments)
                .newJoinersThisMonth(newJoinersThisMonth)
                .employeesOnLeave(employeesOnLeave)
                .pendingLeaveRequests(pendingLeaveRequests)
                .checkedInToday(checkedInToday)
                .totalMonthlyPayroll(totalMonthlyPayroll)
                .departmentDistribution(departmentDistribution)
                .employmentStatusDistribution(statusDistribution)
                .monthlyHiringTrends(monthlyHiringTrends)
                .attendanceOverview(attendanceOverview)
                .recentEmployees(recentEmployees)
                .recentPendingLeaves(recentPendingLeaves)
                .recentActivity(recentActivity)
                .build();
    }

    private List<MonthlyTrendItem> buildMonthlyHiringTrends(YearMonth currentMonth, long totalEmployees) {
        YearMonth startMonth = currentMonth.minusMonths(5);
        List<LocalDate> joiningDates = employeeRepository.findJoiningDatesSince(startMonth.atDay(1));

        Map<YearMonth, Long> hiresByMonth = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) {
            hiresByMonth.put(currentMonth.minusMonths(i), 0L);
        }
        long recentWindowTotal = 0;
        for (LocalDate d : joiningDates) {
            YearMonth ym = YearMonth.from(d);
            if (hiresByMonth.containsKey(ym)) {
                hiresByMonth.put(ym, hiresByMonth.get(ym) + 1);
                recentWindowTotal++;
            }
        }

        long runningHeadcount = Math.max(0, totalEmployees - recentWindowTotal);
        List<MonthlyTrendItem> trends = new ArrayList<>();
        for (Map.Entry<YearMonth, Long> entry : hiresByMonth.entrySet()) {
            runningHeadcount += entry.getValue();
            trends.add(MonthlyTrendItem.builder()
                    .month(entry.getKey().format(MONTH_LABEL_FMT))
                    .hires(entry.getValue())
                    .totalHeadcount(runningHeadcount)
                    .build());
        }
        return trends;
    }

    private List<AttendanceDaySummaryItem> buildAttendanceOverview(LocalDate today) {
        LocalDate start = today.minusDays(6);
        List<Attendance> records = attendanceRepository.findByWorkDateBetween(start, today);

        Map<LocalDate, List<Attendance>> grouped = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            grouped.put(today.minusDays(i), new ArrayList<>());
        }
        for (Attendance record : records) {
            List<Attendance> bucket = grouped.get(record.getWorkDate());
            if (bucket != null) {
                bucket.add(record);
            }
        }

        return grouped.entrySet().stream()
                .map(entry -> {
                    List<Attendance> dayRecords = entry.getValue();
                    long present = dayRecords.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
                    long late = dayRecords.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
                    long half = dayRecords.stream().filter(a -> a.getStatus() == AttendanceStatus.HALF_DAY).count();
                    long absent = dayRecords.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
                    return AttendanceDaySummaryItem.builder()
                            .date(entry.getKey().format(DAY_LABEL_FMT))
                            .present(present)
                            .late(late)
                            .halfDay(half)
                            .absent(absent)
                            .build();
                })
                .toList();
    }
}
