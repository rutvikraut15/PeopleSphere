package com.employeemanagement.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardSummaryResponse {

    private long totalEmployees;
    private long activeEmployees;
    private long totalDepartments;
    private long newJoinersThisMonth;
    private long employeesOnLeave;
    private long pendingLeaveRequests;
    private long checkedInToday;
    private BigDecimal totalMonthlyPayroll;

    private List<DepartmentDistributionItem> departmentDistribution;
    private List<StatusDistributionItem> employmentStatusDistribution;
    private List<MonthlyTrendItem> monthlyHiringTrends;
    private List<AttendanceDaySummaryItem> attendanceOverview;
    private List<EmployeeResponse> recentEmployees;
    private List<LeaveResponse> recentPendingLeaves;
    private List<ActivityItem> recentActivity;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DepartmentDistributionItem {
        private Long departmentId;
        private String departmentName;
        private long count;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusDistributionItem {
        private String status;
        private long count;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyTrendItem {
        private String month;
        private long hires;
        private long totalHeadcount;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AttendanceDaySummaryItem {
        private String date;
        private long present;
        private long late;
        private long halfDay;
        private long absent;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActivityItem {
        private String type;
        private String title;
        private String description;
        private Instant timestamp;
    }
}
