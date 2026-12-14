package com.packsport.center.internal.repository;

import com.packsport.center.internal.model.Center;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CenterRepository extends JpaRepository<Center, java.util.UUID> {

    List<Center> findBySource(String source);

    /**
     * The active centers worth ranking for a search (#292), already normalized
     * ({@link com.packsport.center.internal.model.SearchText}): those that contain its longest
     * word, or look like the whole search despite a typo (pg_trgm's word similarity, from 0 to 1).
     * The closest first, up to `limit`; {@code CenterRanking} then orders them.
     */
    @Query(value = """
            select * from center c
            where c.active
              and (c.search_text like concat('%', :word, '%')
                   or word_similarity(:query, c.search_text) >= :similarity)
            order by word_similarity(:query, c.search_text) desc, c.name
            limit :limit""", nativeQuery = true)
    List<Center> candidates(@Param("query") String query, @Param("word") String word,
                            @Param("similarity") double similarity, @Param("limit") int limit);
}
