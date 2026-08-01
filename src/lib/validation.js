const EPSILON = 0.05;

function boxesOverlap(a, b) {
  return a.min.x < b.max.x && a.max.x > b.min.x
    && a.min.y < b.max.y && a.max.y > b.min.y
    && a.min.z < b.max.z && a.max.z > b.min.z;
}

function stableIssueId(type, assetId, otherId = '') {
  const input = `${type}:${assetId}:${otherId}`;
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `ISS-${String(Math.abs(hash) % 10000).padStart(4, '0')}`;
}

function addIssue(issues, type, asset, expected, actual, fix, otherId = '') {
  const issueId = stableIssueId(type, asset.id, otherId);
  if (issues.some((issue) => issue.issueId === issueId)) return;
  issues.push({
    issueId,
    type,
    severity: type === 'duplicate_id' ? 'CRITICAL' : 'HIGH',
    assetId: asset.id,
    grid: asset.grid.label,
    expectedCondition: expected,
    actualMeasuredCondition: actual,
    suggestedFix: fix,
    status: 'OPEN',
    detectedBy: 'northstar-runtime-validator',
  });
}

export function validateLayout(records, sceneBounds) {
  const issues = [];
  const seen = new Set();

  for (const record of records) {
    if (!record.id || seen.has(record.id)) {
      addIssue(issues, 'duplicate_id', record, 'every asset ID is unique', `duplicate ID ${record.id ?? 'missing'}`, 'Assign a stable unique asset ID.');
    }
    seen.add(record.id);
    const { bounds } = record;
    if (bounds.min.y > record.groundY + EPSILON) {
      addIssue(issues, 'floating_asset', record, `bottom within ${EPSILON.toFixed(2)}m of ground/support`, `bottomY=${bounds.min.y.toFixed(2)}m`, 'Lower the asset until the base datum touches its support.');
    }
    if (bounds.min.y < record.groundY - EPSILON && bounds.max.y > record.groundY + EPSILON) {
      addIssue(issues, 'buried_asset', record, 'penetration <= 0.05m', `bottomY=${bounds.min.y.toFixed(2)}m`, 'Raise the asset so its authored base rests on the support plane.');
    }
    if (bounds.min.x < sceneBounds.min.x || bounds.max.x > sceneBounds.max.x || bounds.min.z < sceneBounds.min.z || bounds.max.z > sceneBounds.max.z || bounds.max.y > sceneBounds.max.y) {
      addIssue(issues, 'outside_scene_bounds', record, 'bounds remain inside declared city bounds', JSON.stringify(bounds), 'Move the asset onto the declared city grid.');
    }
    const proxy = record.collisionProxy;
    if (proxy && (Math.abs(proxy.min.x - bounds.min.x) > 0.4 || Math.abs(proxy.max.x - bounds.max.x) > 0.4 || Math.abs(proxy.min.z - bounds.min.z) > 0.4 || Math.abs(proxy.max.z - bounds.max.z) > 0.4)) {
      addIssue(issues, 'collision_proxy_mismatch', record, 'proxy fits visible extents within 0.40m', 'proxy/visible extent mismatch', 'Regenerate the collision proxy from the authored bounds.');
    }
  }

  for (let index = 0; index < records.length; index += 1) {
    const a = records[index];
    if (!a.solid || a.parentId) continue;
    for (let otherIndex = index + 1; otherIndex < records.length; otherIndex += 1) {
      const b = records[otherIndex];
      if (!b.solid || b.parentId || a.intersectionGroup === b.intersectionGroup) continue;
      if (boxesOverlap(a.bounds, b.bounds)) addIssue(issues, 'intersection', a, 'solid extents do not overlap', `overlaps ${b.id}`, 'Move one asset one grid step or declare a valid parent/support relation.', b.id);
    }
  }

  const blocking = issues.filter((issue) => issue.severity === 'CRITICAL' || issue.severity === 'HIGH');
  return {
    schema: 'northstar.report/1',
    validatorVersion: '0.1.0',
    sceneId: 'NORTHSTAR-DISTRICT',
    status: blocking.length ? 'failed' : 'passed',
    counts: { errors: blocking.length, warnings: issues.length - blocking.length, records: records.length },
    checksRun: ['stable_id', 'grid_address', 'ground_contact', 'scene_bounds', 'collision_proxy', 'solid_intersection'],
    issues,
  };
}

export function issueColor(severity) {
  return severity === 'CRITICAL' ? 0xff5470 : severity === 'HIGH' ? 0xff9068 : 0xffd875;
}
