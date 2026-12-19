package com.employeemanagement.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.employeemanagement.dto.PageResponse;
import com.employeemanagement.dto.PayrollBatchRequest;
import com.employeemanagement.dto.PayrollCreateRequest;
import com.employeemanagement.dto.PayrollResponse;
import com.employeemanagement.dto.PayrollStatusUpdateRequest;
import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.PayrollRecord;
import com.employeemanagement.entity.enums.EmploymentStatus;
import com.employeemanagement.entity.enums.NotificationType;
import com.employeemanagement.entity.enums.PayrollStatus;
import com.employeemanagement.exception.BusinessRuleException;
import com.employeemanagement.exception.DuplicateResourceException;
import com.employeemanagement.exception.ForbiddenOperationException;
import com.employeemanagement.exception.ResourceNotFoundException;
import com.employeemanagement.repository.EmployeeRepository;
import com.employeemanagement.repository.PayrollRecordRepository;
import com.employeemanagement.security.SecurityUtils;
import com.employeemanagement.security.UserPrincipal;

@Service
public class PayrollService {

    private static final BigDecimal DEFAULT_ALLOWANCE_RATE = new BigDecimal("0.15");
    private static final BigDecimal DEFAULT_DEDUCTION_RATE = new BigDecimal("0.10");

    private final PayrollRecordRepository payrollRecordRepository;
    private final EmployeeRepository employeeRepository;
    private final NotificationService notificationService;

    public PayrollService(
            PayrollRecordRepository payrollRecordRepository,
            EmployeeRepository employeeRepository,
            NotificationService notificationService) {
        this.payrollRecordRepository = payrollRecordRepository;
        this.employeeRepository = employeeRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public PayrollResponse createPayroll(PayrollCreateRequest request, UserPrincipal principal) {
        if (!principal.isAdminOrHr()) {
            throw new ForbiddenOperationException("Only HR or Administrators can generate payroll records.");
        }

        Employee employee = employeeRepository.findByIdWithDetails(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Employee not found with ID: " + request.getEmployeeId()));

        if (payrollRecordRepository.existsByEmployeeEmployeeIdAndPayYearAndPayMonth(
                employee.getEmployeeId(), request.getPayYear(), request.getPayMonth())) {
            throw new DuplicateResourceException(
                    "Payroll record already exists for " + employee.getFirstName() + " " + employee.getLastName()
                            + " for " + request.getPayYear() + "-" + String.format("%02d", request.getPayMonth()) + ".");
        }

        BigDecimal basic = request.getBasicSalary() != null
                ? request.getBasicSalary()
                : (employee.getSalary() != null ? employee.getSalary() : BigDecimal.ZERO);
        BigDecimal allowances = request.getAllowances() != null ? request.getAllowances() : BigDecimal.ZERO;
        BigDecimal bonus = request.getBonus() != null ? request.getBonus() : BigDecimal.ZERO;
        BigDecimal deductions = request.getDeductions() != null ? request.getDeductions() : BigDecimal.ZERO;

        BigDecimal gross = basic.add(allowances).add(bonus).setScale(2, RoundingMode.HALF_UP);
        if (deductions.compareTo(gross) > 0) {
            throw new BusinessRuleException("Deductions cannot exceed gross salary.");
        }
        BigDecimal net = gross.subtract(deductions).setScale(2, RoundingMode.HALF_UP);

        PayrollRecord record = PayrollRecord.builder()
                .employee(employee)
                .payYear(request.getPayYear())
                .payMonth(request.getPayMonth())
                .basicSalary(basic.setScale(2, RoundingMode.HALF_UP))
                .allowances(allowances.setScale(2, RoundingMode.HALF_UP))
                .bonus(bonus.setScale(2, RoundingMode.HALF_UP))
                .deductions(deductions.setScale(2, RoundingMode.HALF_UP))
                .grossSalary(gross)
                .netSalary(net)
                .status(PayrollStatus.PROCESSED)
                .notes(request.getNotes() != null ? request.getNotes().trim() : null)
                .build();

        PayrollRecord saved = payrollRecordRepository.save(record);

        notificationService.notifyUser(
                employee.getUser(),
                NotificationType.PAYROLL_GENERATED,
                "Payslip Ready",
                "Your payslip for " + request.getPayYear() + "-" + String.format("%02d", request.getPayMonth())
                        + " has been processed.",
                "/payroll"
        );

        return toResponse(saved);
    }

    @Transactional
    public List<PayrollResponse> generateBatchPayroll(PayrollBatchRequest request, UserPrincipal principal) {
        if (!principal.isAdminOrHr()) {
            throw new ForbiddenOperationException("Only HR or Administrators can run batch payroll.");
        }

        List<Employee> employees = employeeRepository.findAll();
        List<PayrollResponse> created = new ArrayList<>();

        for (Employee employee : employees) {
            if (employee.getEmploymentStatus() == EmploymentStatus.INACTIVE) {
                continue;
            }
            if (payrollRecordRepository.existsByEmployeeEmployeeIdAndPayYearAndPayMonth(
                    employee.getEmployeeId(), request.getPayYear(), request.getPayMonth())) {
                continue;
            }
            BigDecimal basic = employee.getSalary() != null
                    ? employee.getSalary().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            BigDecimal allowances = basic.multiply(DEFAULT_ALLOWANCE_RATE).setScale(2, RoundingMode.HALF_UP);
            BigDecimal bonus = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            BigDecimal gross = basic.add(allowances).add(bonus).setScale(2, RoundingMode.HALF_UP);
            BigDecimal deductions = gross.multiply(DEFAULT_DEDUCTION_RATE).setScale(2, RoundingMode.HALF_UP);
            BigDecimal net = gross.subtract(deductions).setScale(2, RoundingMode.HALF_UP);

            PayrollRecord record = PayrollRecord.builder()
                    .employee(employee)
                    .payYear(request.getPayYear())
                    .payMonth(request.getPayMonth())
                    .basicSalary(basic)
                    .allowances(allowances)
                    .bonus(bonus)
                    .deductions(deductions)
                    .grossSalary(gross)
                    .netSalary(net)
                    .status(PayrollStatus.PROCESSED)
                    .notes("Standard monthly batch run (internal calculation)")
                    .build();

            PayrollRecord saved = payrollRecordRepository.save(record);
            notificationService.notifyUser(
                    employee.getUser(),
                    NotificationType.PAYROLL_GENERATED,
                    "Payslip Ready",
                    "Your payslip for " + request.getPayYear() + "-" + String.format("%02d", request.getPayMonth())
                            + " has been processed.",
                    "/payroll"
            );
            created.add(toResponse(saved));
        }
        return created;
    }

    @Transactional
    public PayrollResponse updateStatus(Long payrollId, PayrollStatusUpdateRequest request, UserPrincipal principal) {
        if (!principal.isAdminOrHr()) {
            throw new ForbiddenOperationException("Only HR or Administrators can update payroll status.");
        }

        PayrollRecord record = payrollRecordRepository.findByPayrollId(payrollId)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll record not found with ID: " + payrollId));

        record.setStatus(request.getStatus());
        if (request.getStatus() == PayrollStatus.PAID && record.getPaidDate() == null) {
            record.setPaidDate(LocalDate.now());
        }
        return toResponse(payrollRecordRepository.save(record));
    }

    @Transactional(readOnly = true)
    public PageResponse<PayrollResponse> getPayrollRecords(
            Long employeeId,
            Integer payYear,
            Integer payMonth,
            int page,
            int size,
            UserPrincipal principal) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));

        if (!principal.isAdminOrHr()) {
            Employee own = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
            if (employeeId != null && !employeeId.equals(own.getEmployeeId())) {
                throw new ForbiddenOperationException("You do not have permission to view another employee's payroll.");
            }
            Page<PayrollResponse> ownPage = payrollRecordRepository
                    .findByEmployeeEmployeeIdOrderByPayYearDescPayMonthDesc(own.getEmployeeId(), pageable)
                    .map(this::toResponse);
            return PageResponse.from(ownPage);
        }

        if (employeeId != null) {
            return PageResponse.from(
                    payrollRecordRepository
                            .findByEmployeeEmployeeIdOrderByPayYearDescPayMonthDesc(employeeId, pageable)
                            .map(this::toResponse));
        }

        if (payYear != null && payMonth != null) {
            return PageResponse.from(
                    payrollRecordRepository
                            .findByPayYearAndPayMonthOrderByEmployeeFirstNameAsc(payYear, payMonth, pageable)
                            .map(this::toResponse));
        }

        return PageResponse.from(
                payrollRecordRepository.findAllByOrderByPayYearDescPayMonthDesc(pageable)
                        .map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PayrollResponse getPayrollById(Long payrollId, UserPrincipal principal) {
        PayrollRecord record = payrollRecordRepository.findByPayrollId(payrollId)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll record not found with ID: " + payrollId));

        if (!principal.isAdminOrHr()) {
            Employee own = SecurityUtils.requireLinkedEmployee(principal, employeeRepository);
            if (!record.getEmployee().getEmployeeId().equals(own.getEmployeeId())) {
                throw new ForbiddenOperationException("You do not have permission to view this payslip.");
            }
        }
        return toResponse(record);
    }

    private PayrollResponse toResponse(PayrollRecord p) {
        Employee e = p.getEmployee();
        String code = e.getEmployeeCode() != null
                ? e.getEmployeeCode()
                : String.format("EMP-%04d", e.getEmployeeId());
        return PayrollResponse.builder()
                .payrollId(p.getPayrollId())
                .employeeId(e.getEmployeeId())
                .employeeCode(code)
                .employeeName(e.getFirstName() + " " + e.getLastName())
                .designation(e.getDesignation())
                .departmentName(e.getDepartment() != null ? e.getDepartment().getDepartmentName() : null)
                .payYear(p.getPayYear())
                .payMonth(p.getPayMonth())
                .basicSalary(p.getBasicSalary())
                .allowances(p.getAllowances())
                .bonus(p.getBonus())
                .deductions(p.getDeductions())
                .grossSalary(p.getGrossSalary())
                .netSalary(p.getNetSalary())
                .status(p.getStatus())
                .paidDate(p.getPaidDate())
                .notes(p.getNotes())
                .createdAt(p.getCreatedAt())
                .build();
    }
}
