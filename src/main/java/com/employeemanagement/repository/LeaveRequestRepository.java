package com.employeemanagement.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.employeemanagement.entity.LeaveRequest;
import com.employeemanagement.entity.enums.LeaveStatus;
import com.employeemanagement.entity.enums.LeaveType;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Optional<LeaveRequest> findByLeaveId(Long leaveId);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<LeaveRequest> findByEmployeeEmployeeIdOrderByCreatedAtDesc(Long employeeId, Pageable pageable);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<LeaveRequest> findByStatusOrderByCreatedAtDesc(LeaveStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    Page<LeaveRequest> findAllByOrderByCreatedAtDesc(Pageable pageable);

    long countByStatus(LeaveStatus status);

    @Query("""
            SELECT COUNT(l) > 0 FROM LeaveRequest l
            WHERE l.employee.employeeId = :employeeId
              AND l.status IN (com.employeemanagement.entity.enums.LeaveStatus.PENDING,
                               com.employeemanagement.entity.enums.LeaveStatus.APPROVED)
              AND l.startDate <= :endDate
              AND l.endDate >= :startDate
            """)
    boolean existsOverlappingLeave(
            @Param("employeeId") Long employeeId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("""
            SELECT COALESCE(SUM(l.totalDays), 0) FROM LeaveRequest l
            WHERE l.employee.employeeId = :employeeId
              AND l.leaveType = :leaveType
              AND l.status = com.employeemanagement.entity.enums.LeaveStatus.APPROVED
              AND YEAR(l.startDate) = :year
            """)
    int sumApprovedDaysByEmployeeAndTypeAndYear(
            @Param("employeeId") Long employeeId,
            @Param("leaveType") LeaveType leaveType,
            @Param("year") int year);

    @Query("""
            SELECT COUNT(DISTINCT l.employee.employeeId) FROM LeaveRequest l
            WHERE l.status = com.employeemanagement.entity.enums.LeaveStatus.APPROVED
              AND l.startDate <= :today
              AND l.endDate >= :today
            """)
    long countEmployeesCurrentlyOnApprovedLeave(@Param("today") LocalDate today);

    @EntityGraph(attributePaths = {"employee", "employee.department"})
    List<LeaveRequest> findTop5ByStatusOrderByCreatedAtDesc(LeaveStatus status);
}
