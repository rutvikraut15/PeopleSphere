package com.employeemanagement.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.dto.AttendanceActionRequest;
import com.employeemanagement.dto.AttendanceResponse;
import com.employeemanagement.dto.AttendanceSummaryResponse;
import com.employeemanagement.dto.PageResponse;
import com.employeemanagement.entity.Attendance;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.enums.AttendanceStatus;
import com.employeemanagement.exception.BusinessRuleException;
import com.employeemanagement.exception.DuplicateResourceException;
import com.employeemanagement.exception.ForbiddenOperationException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.AttendanceRepository;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.security.UserPrincipal;

@Service
public class AttendanceService {

    private static final LocalTime LATE_THRESHOLD = LocalTime.of(9, 30);

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            EmployeeRepository employeeRepository) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional
    public AttendanceResponse checkIn(AttendanceActionRequest request, UserPrincipal principal) {
        Employee employee = resolveTargetEmployee(request != null ? request.getEmployeeId() : null, principal);
        LocalDate today = LocalDate.now();

        if (attendanceRepository.findByEmployeeEmployeeIdAndWorkDate(employee.getEmployeeId(), today).isPresent()) {
            throw new DuplicateResourceException("Attendance check-in has already been recorded for today.");
        }

        LocalDateTime now = LocalDateTime.now();
        AttendanceStatus status = now.toLocalTime().isAfter(LATE_THRESHOLD)
                ? AttendanceStatus.LATE
                : AttendanceStatus.PRESENT;

        Attendance attendance = Attendance.builder()
                .employee(employee)
                .workDate(today)
                .checkInTime(now)
                .status(status)
                .notes(request != null && request.getNotes() != null ? request.getNotes().trim() : null)
                .build();

        return toResponse(attendanceRepository.save(attendance));
    }

    @Transactional
    public AttendanceResponse checkOut(AttendanceActionRequest request, UserPrincipal principal) {
        Employee employee = resolveTargetEmployee(request != null ? request.getEmployeeId() : null, principal);
        LocalDate today = LocalDate.now();

        Attendance attendance = attendanceRepository
                .findByEmployeeEmployeeIdAndWorkDate(employee.getEmployeeId(), today)
                .orElseThrow(() -> new BusinessRuleException(
                        "Cannot check out before checking in for today."));

        if (attendance.getCheckOutTime() != null) {
            throw new BusinessRuleException("Attendance check-out has already been completed for today.");
        }

        LocalDateTime now = LocalDateTime.now();
        long minutes = Math.max(0, Duration.between(attendance.getCheckInTime(), now).toMinutes());
        BigDecimal hours = BigDecimal.valueOf(minutes)
                .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);

        attendance.setCheckOutTime(now);
        attendance.setWorkHours(hours);
        if (hours.compareTo(BigDecimal.valueOf(4)) < 0) {
            attendance.setStatus(AttendanceStatus.HALF_DAY);
        }
        if (request != null && request.getNotes() != null && !request.getNotes().isBlank()) {
            attendance.setNotes(request.getNotes().trim());
        }

        return toResponse(attendanceRepository.save(attendance));
    }

    @Transactional(readOnly = true)
    public PageResponse<AttendanceResponse> getAttendanceRecords(
            Long employeeId,
            LocalDate startDate,
            LocalDate endDate,
            int page,
            int size,
            UserPrincipal principal) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));

        if (!principal.isAdminOrHr()) {
            Employee own = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
            if (employeeId != null && !employeeId.equals(own.getEmployeeId())) {
                throw new ForbiddenOperationException("You can only view your own attendance records.");
            }
            Page<AttendanceResponse> ownPage = attendanceRepository
                    .findByEmployeeEmployeeIdOrderByWorkDateDesc(own.getEmployeeId(), pageable)
                    .map(this::toResponse);
            return PageResponse.from(ownPage);
        }

        if (employeeId != null) {
            Page<AttendanceResponse> byEmp = attendanceRepository
                    .findByEmployeeEmployeeIdOrderByWorkDateDesc(employeeId, pageable)
                    .map(this::toResponse);
            return PageResponse.from(byEmp);
        }

        LocalDate effectiveEnd = endDate != null ? endDate : LocalDate.now();
        LocalDate effectiveStart = startDate != null ? startDate : effectiveEnd.minusDays(30);
        Page<AttendanceResponse> rangePage = attendanceRepository
                .findByWorkDateBetweenOrderByWorkDateDescCheckInTimeDesc(effectiveStart, effectiveEnd, pageable)
                .map(this::toResponse);
        return PageResponse.from(rangePage);
    }

    @Transactional(readOnly = true)
    public AttendanceSummaryResponse getMonthlySummary(
            Long requestedEmployeeId,
            Integer year,
            Integer month,
            UserPrincipal principal) {
        Employee employee = resolveTargetEmployee(requestedEmployeeId, principal);
        LocalDate now = LocalDate.now();
        int targetYear = year != null ? year : now.getYear();
        int targetMonth = month != null ? month : now.getMonthValue();

        YearMonth ym = YearMonth.of(targetYear, targetMonth);
        List<Attendance> records = attendanceRepository
                .findByEmployeeEmployeeIdAndWorkDateBetweenOrderByWorkDateAsc(
                        employee.getEmployeeId(),
                        ym.atDay(1),
                        ym.atEndOfMonth());

        long present = records.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long late = records.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        long half = records.stream().filter(a -> a.getStatus() == AttendanceStatus.HALF_DAY).count();
        long absent = records.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        BigDecimal totalHours = records.stream()
                .map(Attendance::getWorkHours)
                .filter(h -> h != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        AttendanceResponse todayRecord = attendanceRepository
                .findByEmployeeEmployeeIdAndWorkDate(employee.getEmployeeId(), now)
                .map(this::toResponse)
                .orElse(null);

        return AttendanceSummaryResponse.builder()
                .year(targetYear)
                .month(targetMonth)
                .totalDays(records.size())
                .presentDays(present)
                .lateDays(late)
                .halfDays(half)
                .absentDays(absent)
                .totalWorkHours(totalHours)
                .todayRecord(todayRecord)
                .build();
    }

    private Employee resolveTargetEmployee(Long requestedEmployeeId, UserPrincipal principal) {
        if (requestedEmployeeId != null) {
            if (!principal.isAdminOrHr()) {
                Employee own = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
                if (!own.getEmployeeId().equals(requestedEmployeeId)) {
                    throw new ForbiddenOperationException("You can only manage your own attendance.");
                }
                return own;
            }
            return employeeRepository.findByIdWithDetails(requestedEmployeeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Employee not found with ID: " + requestedEmployeeId));
        }
        return SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
    }

    private AttendanceResponse toResponse(Attendance a) {
        Employee e = a.getEmployee();
        String code = e.getEmployeeCode() != null
                ? e.getEmployeeCode()
                : String.format("EMP-%04d", e.getEmployeeId());
        return AttendanceResponse.builder()
                .attendanceId(a.getAttendanceId())
                .employeeId(e.getEmployeeId())
                .employeeCode(code)
                .employeeName(e.getFirstName() + " " + e.getLastName())
                .departmentName(e.getDepartment() != null ? e.getDepartment().getDepartmentName() : null)
                .workDate(a.getWorkDate())
                .checkInTime(a.getCheckInTime())
                .checkOutTime(a.getCheckOutTime())
                .workHours(a.getWorkHours())
                .status(a.getStatus())
                .notes(a.getNotes())
                .build();
    }
}
