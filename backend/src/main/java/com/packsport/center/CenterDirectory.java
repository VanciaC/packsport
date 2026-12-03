package com.packsport.center;

import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.repository.CenterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The public API of the centers module: find a center by id, for the modules that point to one. */
@Service
@Transactional(readOnly = true)
public class CenterDirectory {

    private final CenterRepository centers;

    public CenterDirectory(CenterRepository centers) {
        this.centers = centers;
    }

    /** Inactive centers too: a match keeps the center it was played at. */
    public Optional<CenterSummary> find(UUID id) {
        return centers.findById(id).map(CenterDirectory::toSummary);
    }

    /** These centers, by id; unknown ids are left out. */
    public Map<UUID, CenterSummary> findAll(Collection<UUID> ids) {
        return centers.findAllById(ids).stream()
                .map(CenterDirectory::toSummary)
                .collect(Collectors.toMap(CenterSummary::id, Function.identity()));
    }

    private static CenterSummary toSummary(Center center) {
        return new CenterSummary(center.getId(), center.getName(), center.getCity(), center.getPostalCode());
    }
}
