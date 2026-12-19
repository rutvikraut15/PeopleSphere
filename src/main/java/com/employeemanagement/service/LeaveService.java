package com.employeemanagement.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.dto.LeaveApplyRequest;
import com.employeemanagement.dto.LeaveBalanceResponse;
import com.employeemanagement.dto.LeaveResponse;
import com.employeemanagement.dto.LeaveReviewRequest;
import com.employeemanagement.dto.PageResponse;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.LeaveRequest;
import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.LeaveStatus;
import com.employeemanagement.entity.enums.LeaveType;
import com.employeemanagement.entity.enums.NotificationType;
import com.employeemanagement.exception.BusinessRuleException;
import com.employeemanagement.exception.ForbiddenOperationException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.LeaveRequestRepository;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.security.UserPrincipal;

@Service
public class LeaveService {

    private static final Map<LeaveType, Integer> ANNUAL_ALLOWANCES = new EnumMap<>(LeaveType.class);

    static {
        ANNUAL_ALLOWANCES.put(LeaveType.ANNUAL, 20);
        ANNUAL_ALLOWANCES.put(LeaveType.SICK, 10);
        ANNUAL_ALLOWANCES.put(LeaveType.CASUAL, 7);
        ANNUAL_ALLOWANCES.put(LeaveType.MATERNITY, 90);
        ANNUAL_ALLOWANCES.put(LeaveType.PATERNITY, 15);
        ANNUAL_ALLOWANCES.put(LeaveType.UNPAID, 30);
    }

    private final LeaveRequestRepository leaveRequestRepository;
    private final EmployeeRepository employeeRepository;
    private final NotificationService notificationService;

    public LeaveService(
            LeaveRequestRepository leaveRequestRepository,
            EmployeeRepository employeeRepository,
            NotificationService notificationService) {
        this.leaveRequestRepository = leaveRequestRepository;
        this.employeeRepository = employeeRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public LeaveResponse applyLeave(LeaveApplyRequest request, UserPrincipal principal) {
        if (request.getEndDate().isBefore(request.getStartDate())) {
            throw new BusinessRuleException("Leave end date cannot be earlier than start date.");
        }

        Employee employee = resolveTargetEmployee(request.getEmployeeId(), principal);
        int totalDays = (int) ChronoUnit.DAYS.between(request.getStartDate(), request.getEndDate()) + 1;
        if (totalDays > 90) {
            throw new BusinessRuleException("A single leave request cannot exceed 90 days.");
        }

        if (leaveRequestRepository.existsOverlappingLeave(
                employee.getEmployeeId(), request.getStartDate(), request.getEndDate())) {
            throw new BusinessRuleException("An active or pending leave request already overlaps with these dates.");
        }

        int allowance = ANNUAL_ALLOWANCES.getOrDefault(request.getLeaveType(), 10);
        int usedDays = leaveRequestRepository.sumApprovedDaysByEmployeeAndTypeAndYear(
                employee.getEmployeeId(), request.getLeaveType(), request.getStartDate().getYear());
        if (usedDays + totalDays > allowance) {
            throw new BusinessRuleException(
                    "Insufficient " + request.getLeaveType().name() + " leave balance. Remaining: "
                            + Math.max(0, allowance - usedDays) + " day(s).");
        }

        LeaveRequest leave = LeaveRequest.builder()
                .employee(employee)
                .leaveType(request.getLeaveType())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .totalDays(totalDays)
                .reason(request.getReason().trim())
                .status(LeaveStatus.PENDING)
                .build();

        LeaveRequest saved = leaveRequestRepository.save(leave);

        notificationService.notifyHrAndAdmin(
                NotificationType.LEAVE_REQUESTED,
                "New Leave Request",
                employee.getFirstName() + " " + employee.getLastName()
                        + " requested " + totalDays + " day(s) of "
                        + request.getLeaveType().name() + " leave.",
                "/leaves"
        );

        return toResponse(saved);
    }

    @Transactional
    public LeaveResponse approveLeave(Long leaveId, LeaveReviewRequest reviewRequest, UserPrincipal principal) {
        if (!principal.isAdminOrHr()) {
            throw new ForbiddenOperationException("Only HR or Administrators can approve leave requests.");
        }

        LeaveRequest leave = leaveRequestRepository.findByLeaveId(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with ID: " + leaveId));

        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new BusinessRuleException("Only pending leave requests can be approved.");
        }

        leave.setStatus(LeaveStatus.APPROVED);
        leave.setReviewedBy(principal.getUsername());
        leave.setReviewedAt(Instant.now());
        leave.setReviewComment(reviewRequest != null && reviewRequest.getReviewComment() != null
                ? reviewRequest.getReviewComment().trim() : null);

        LocalDate today = LocalDate.now();
        if (!today.isBefore(leave.getStartDate()) && !today.isAfter(leave.getEndDate())) {
            Employee emp = leave.getEmployee();
            emp.setEmploymentStatus(EmploymentStatus.ON_LEAVE);
            employeeRepository.save(emp);
        }

        LeaveRequest saved = leaveRequestRepository.save(leave);

        notificationService.notifyUser(
                leave.getEmployee().getUser(),
                NotificationType.LEAVE_APPROVED,
                "Leave Request Approved",
                "Your " + leave.getLeaveType().name() + " leave (" + leave.getStartDate() + " to "
                        + leave.getEndDate() + ") was approved by " + principal.getFullName() + ".",
                "/leaves"
        );

        return toResponse(saved);
    }

    @Transactional
    public LeaveResponse rejectLeave(Long leaveId, LeaveReviewRequest reviewRequest, UserPrincipal principal) {
        if (!principal.isAdminOrHr()) {
            throw new ForbiddenOperationException("Only HR or Administrators can reject leave requests.");
        }

        LeaveRequest leave = leaveRequestRepository.findByLeaveId(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with ID: " + leaveId));

        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new BusinessRuleException("Only pending leave requests can be rejected.");
        }

        leave.setStatus(LeaveStatus.REJECTED);
        leave.setReviewedBy(principal.getUsername());
        leave.setReviewedAt(Instant.now());
        leave.setReviewComment(reviewRequest != null && reviewRequest.getReviewComment() != null
                ? reviewRequest.getReviewComment().trim() : null);

        LeaveRequest saved = leaveRequestRepository.save(leave);

        notificationService.notifyUser(
                leave.getEmployee().getUser(),
                NotificationType.LEAVE_REJECTED,
                "Leave Request Rejected",
                "Your " + leave.getLeaveType().name() + " leave (" + leave.getStartDate() + " to "
                        + leave.getEndDate() + ") was declined.",
                "/leaves"
        );

        return toResponse(saved);
    }

    @Transactional
    public LeaveResponse cancelLeave(Long leaveId, UserPrincipal principal) {
        LeaveRequest leave = leaveRequestRepository.findByLeaveId(leaveId)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found with ID: " + leaveId));

        if (!principal.isAdminOrHr()) {
            Employee own = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
            if (!leave.getEmployee().getEmployeeId().equals(own.getEmployeeId())) {
                throw new ForbiddenOperationException("You can only cancel your own leave requests.");
            }
        }

        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new BusinessRuleException("Only pending leave requests can be cancelled.");
        }

        leave.setStatus(LeaveStatus.CANCELLED);
        return toResponse(leaveRequestRepository.save(leave));
    }

    @Transactional(readOnly = true)
    public PageResponse<LeaveResponse> getLeaves(
            LeaveStatus status,
            Long employeeId,
            int page,
            int size,
            UserPrincipal principal) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));

        if (!principal.isAdminOrHr()) {
            Employee own = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
            Page<LeaveResponse> ownLeaves = leaveRequestRepository
                    .findByEmployeeEmployeeIdOrderByCreatedAtDesc(own.getEmployeeId(), pageable)
                    .map(LeaveService::toResponse);
            return PageResponse.from(ownLeaves);
        }

        if (employeeId != null) {
            return PageResponse.from(
                    leaveRequestRepository.findByEmployeeEmployeeIdOrderByCreatedAtDesc(employeeId, pageable)
                            .map(LeaveService::toResponse));
        }

        if (status != null) {
            return PageResponse.from(
                    leaveRequestRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                            .map(LeaveService::toResponse));
        }

        return PageResponse.from(
                leaveRequestRepository.findAllByOrderByCreatedAtDesc(pageable)
                        .map(LeaveService::toResponse));
    }

    @Transactional(readOnly = true)
    public LeaveBalanceResponse getLeaveBalances(Long requestedEmployeeId, Integer year, UserPrincipal principal) {
        Employee employee = resolveTargetEmployee(requestedEmployeeId, principal);
        int targetYear = year != null ? year : LocalDate.now().getYear();

        List<LeaveBalanceResponse.BalanceItem> items = ANNUAL_ALLOWANCES.entrySet().stream()
                .map(entry -> {
                    int used = leaveRequestRepository.sumApprovedDaysByEmployeeAndTypeAndYear(
                            employee.getEmployeeId(), entry.getKey(), targetYear);
                    int remaining = Math.max(0, entry.getValue() - used);
                    return LeaveBalanceResponse.BalanceItem.builder()
                            .leaveType(entry.getKey())
                            .annualAllowance(entry.getValue())
                            .usedDays(used)
                            .remainingDays(remaining)
                            .build();
                })
                .toList();

        return LeaveBalanceResponse.builder()
                .employeeId(employee.getEmployeeId())
                .year(targetYear)
                .balances(items)
                .build();
    }

    private Employee resolveTargetEmployee(Long requestedEmployeeId, UserPrincipal principal) {
        if (requestedEmployeeId != null) {
            if (!principal.isAdminOrHr()) {
                Employee own = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
                if (!own.getEmployeeId().equals(requestedEmployeeId)) {
                    throw new ForbiddenOperationException("You can only view or apply leave for yourself.");
                }
                return own;
            }
            return employeeRepository.findByIdWithDetails(requestedEmployeeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Employee not found with ID: " + requestedEmployeeId));
        }
        return SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
    }

    public static LeaveResponse toResponse(LeaveRequest l) {
        Employee e = l.getEmployee();
        String code = e.getEmployeeCode() != null
                ? e.getEmployeeCode()
                : String.format("EMP-%04d", e.getEmployeeId());
        return LeaveResponse.builder()
                .leaveId(l.getLeaveId())
                .employeeId(e.getEmployeeId())
                .employeeCode(code)
                .employeeName(e.getFirstName() + " " + e.getLastName())
                .departmentName(e.getDepartment() != null ? e.getDepartment().getDepartmentName() : null)
                .leaveType(l.getLeaveType())
                .startDate(l.getStartDate())
                .endDate(l.getEndDate())
                .totalDays(l.getTotalDays())
                .reason(l.getReason())
                .status(l.getStatus())
                .reviewComment(l.getReviewComment())
                .reviewedBy(l.getReviewedBy())
                .reviewedAt(l.getReviewedAt())
                .createdAt(l.getCreatedAt())
                .build();
    }
}
