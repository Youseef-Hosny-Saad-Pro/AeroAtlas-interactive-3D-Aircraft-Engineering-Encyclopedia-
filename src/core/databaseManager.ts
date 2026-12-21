import type { EngineeringRecord, MaterialRecord, SearchResult } from './types';

/**
 * Pure search and database indexing logic (no browser dependencies so node:test runs cleanly).
 */
export function searchRecords(
  records: Map<string, EngineeringRecord>,
  rawQuery: string
): SearchResult[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const tokens = q.split(/\s+/).filter(Boolean);
  const results: SearchResult[] = [];

  for (const rec of records.values()) {
    let score = 0;
    const matchFields = new Set<string>();

    const check = (value: string | undefined, weight: number, label: string) => {
      if (!value) return;
      const lower = value.toLowerCase();
      for (const tok of tokens) {
        if (lower === tok) {
          score += weight * 2.5;
          matchFields.add(label);
        } else if (lower.includes(tok)) {
          score += weight;
          matchFields.add(label);
        }
      }
    };

    check(rec.component_id, 12, 'ID');
    check(rec.short_name, 10, 'Name');
    check(rec.name, 9, 'Name');
    check(rec.ata_chapter, 8, 'ATA');
    check(rec.category, 5, 'Category');
    check(rec.subcategory, 5, 'Subcategory');
    check(rec.component_type, 4, 'Type');
    check(rec.engineering_description.purpose, 3, 'Function');
    check(rec.educational_content.basic_explanation, 2, 'Education');
    check(rec.educational_content.engineering_explanation, 1.5, 'Education');

    for (const alt of rec.alternative_names || []) check(alt, 7, 'Alias');
    for (const mat of rec.materials || []) {
      check(mat.designation, 5, 'Material');
      check(mat.type, 4, 'Material');
    }
    for (const proc of rec.manufacturing?.processes || []) check(proc, 4, 'Manufacturing');
    for (const load of rec.engineering_properties?.load_types || []) check(load, 3, 'Load');
    for (const sys of rec.related_systems || []) check(sys, 3, 'System');

    if (score > 0) {
      results.push({
        component_id: rec.component_id,
        name: rec.name,
        category: rec.category,
        subcategory: rec.subcategory,
        status: rec.verification_status,
        match_fields: Array.from(matchFields),
        score,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

export class DatabaseManager {
  private records = new Map<string, EngineeringRecord>();
  private materials = new Map<string, MaterialRecord>();

  setRecords(records: Map<string, EngineeringRecord>) {
    this.records = new Map(records);
  }

  setMaterials(materials: MaterialRecord[]) {
    this.materials.clear();
    for (const m of materials) {
      this.materials.set(m.material_id, m);
    }
  }

  getRecord(id: string): EngineeringRecord | undefined {
    return this.records.get(id);
  }

  getAllRecords(): Map<string, EngineeringRecord> {
    return this.records;
  }

  getMaterial(id: string): MaterialRecord | undefined {
    return this.materials.get(id);
  }

  getAllMaterials(): MaterialRecord[] {
    return Array.from(this.materials.values());
  }

  search(query: string): SearchResult[] {
    return searchRecords(this.records, query);
  }
}
