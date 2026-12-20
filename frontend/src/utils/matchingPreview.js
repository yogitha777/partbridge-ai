/**
 * TEMPORARY Phase 2 preview matcher (client-side only).
 * In Phase 5, this will be replaced by the Python FastAPI specification-matching engine.
 *
 * Safety rule: Never claim exact compatibility from similar names alone.
 * Any result that is not an exact part-number match is marked "Potential Match"
 * with an explicit human verification warning.
 */

function normalizeToken(value) {
  return (value || '').toLowerCase().replace(/[\s\-_/.]+/g, '')
}

export function searchSparePartsPreview(query, inventory, factories) {
  const trimmed = (query || '').trim()
  if (!trimmed) return []

  const qLower = trimmed.toLowerCase()
  const qNorm = normalizeToken(trimmed)
  const terms = qLower.split(/\s+/).filter((t) => t.length >= 2)

  const factoryMap = new Map(factories.map((f) => [f.id, f]))
  const results = []

  for (const part of inventory) {
    const factory = factoryMap.get(part.factoryId)
    const partNumNorm = normalizeToken(part.partNumber)
    const searchable = [
      part.name,
      part.partNumber,
      part.category,
      part.specs,
      ...(part.keywords || []),
      factory?.name || '',
    ]
      .join(' ')
      .toLowerCase()

    // Exact part-number match only (ignores case, spaces, dashes).
    const isExactPartNumber = qNorm.length >= 4 && partNumNorm === qNorm

    const matchedTerms = terms.filter((t) => {
      const tNorm = normalizeToken(t)
      return (
        searchable.includes(t) ||
        (tNorm.length >= 3 && normalizeToken(searchable).includes(tNorm))
      )
    })

    const isSubstringMatch = searchable.includes(qLower)

    if (!isExactPartNumber && !isSubstringMatch && matchedTerms.length === 0) {
      continue
    }

    const relevanceScore = isExactPartNumber
      ? 100
      : Math.min(89, Math.round((matchedTerms.length / Math.max(terms.length, 1)) * 75) + (isSubstringMatch ? 12 : 0))

    if (isExactPartNumber) {
      results.push({
        part,
        factory,
        matchType: 'exact',
        score: relevanceScore,
        explanation: `Exact part number match (${part.partNumber}). Listed specification: ${part.specs}.`,
        verificationWarning:
          'Even for exact part numbers, confirm condition, lot/seal integrity, and supplier stock before dispatch (simulated demo data).',
      })
    } else {
      const hitSummary = matchedTerms.length > 0 ? matchedTerms.slice(0, 4).join(', ') : trimmed
      results.push({
        part,
        factory,
        matchType: 'potential',
        score: relevanceScore,
        explanation: `Potential match based on preview term overlap (${hitSummary}). Listed specification: ${part.specs}.`,
        verificationWarning:
          'Compatibility is NOT guaranteed from similar part names or keywords. Have a maintenance engineer verify exact dimensions, mounting, voltage/pressure ratings, and tolerances before ordering.',
      })
    }
  }

  return results.sort((a, b) => {
    if (a.matchType !== b.matchType) return a.matchType === 'exact' ? -1 : 1
    if (b.score !== a.score) return b.score - a.score
    return (a.factory?.distanceKm ?? 99) - (b.factory?.distanceKm ?? 99)
  })
}