package com.packsport.center.internal.repository;

import com.packsport.center.internal.model.Center;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CenterRepository extends JpaRepository<Center, java.util.UUID> {

    List<Center> findBySource(String source);

    /**
     * Active centers whose name, postal code or city contain every word of the search, already
     * normalized ({@link com.packsport.center.internal.model.SearchText}). Up to two words, which
     * covers "urban toulouse"; more are ignored by the caller.
     */
    @Query("""
            select c from Center c
            where c.active and c.searchText like concat('%', :first, '%')
              and c.searchText like concat('%', :second, '%')
            order by c.name, c.city""")
    List<Center> search(@Param("first") String first, @Param("second") String second, Limit limit);
}
