package com.employeemanagement.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.employeemanagement.entity.Employee;
import com.employeemanagement.entity.enums.EmploymentStatus;

public interface EmployeeRepository extends JpaRepository<Employee, Long>, JpaSpecificationExecutor<Employee> {

    boolean existsByEmail(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndEmployeeIdNot(String email, Long employeeId);

    boolean existsByDepartmentDepartmentId(Long departmentId);

    long countByDepartmentDepartmentId(Long departmentId);

    long countByEmploymentStatus(EmploymentStatus status);

    long countByJoiningDateBetween(LocalDate startDate, LocalDate endDate);

    @EntityGraph(attributePaths = {"department", "user"})
    Optional<Employee> findByEmail(String email);

    @EntityGraph(attributePaths = {"department", "user"})
    Optional<Employee> findByEmailIgnoreCase(String email);

    @EntityGraph(attributePaths = {"department", "user"})
    Optional<Employee> findByUserUserId(Long userId);

    @EntityGraph(attributePaths = {"department", "user"})
    @Query("SELECT e FROM Employee e WHERE e.employeeId = :id")
    Optional<Employee> findByIdWithDetails(@Param("id") Long id);

    @Override
    @EntityGraph(attributePaths = {"department", "user"})
    Page<Employee> findAll(Specification<Employee> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"department"})
    Page<Employee> findAll(Pageable pageable);

    @EntityGraph(attributePaths = {"department"})
    Page<Employee> findByFirstNameContainingIgnoreCase(String firstName, Pageable pageable);

    @EntityGraph(attributePaths = {"department"})
    List<Employee> findByDepartmentDepartmentIdOrderByFirstNameAsc(Long departmentId);

    @EntityGraph(attributePaths = {"department"})
    List<Employee> findTop6ByOrderByCreatedAtDesc();

    @Query("SELECT DISTINCT e.designation FROM Employee e WHERE e.designation IS NOT NULL ORDER BY e.designation ASC")
    List<String> findDistinctDesignations();

    @Query("""
            SELECT COALESCE(e.employmentStatus, com.employeemanagement.entity.enums.EmploymentStatus.ACTIVE) AS status,
                   COUNT(e.employeeId) AS count
            FROM Employee e
            GROUP BY e.employmentStatus
            """)
    List<Object[]> countGroupByEmploymentStatus();

    @Query("SELECT e.joiningDate FROM Employee e WHERE e.joiningDate IS NOT NULL AND e.joiningDate >= :fromDate")
    List<LocalDate> findJoiningDatesSince(@Param("fromDate") LocalDate fromDate);
}
