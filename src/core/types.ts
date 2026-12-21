/**
 * Core TypeScript contracts for the Interactive 3D Commercial Aircraft Engineering Encyclopedia.
 * Mirrors /database/component-schema.json.
 */

export type VerificationClassification =
  | 'VERIFIED'
  | 'DOCUMENTED'
  | 'EDUCATIONAL'
  | 'ESTIMATED'
  | 'UNKNOWN';

export type VisualizationMode =
  | 'glass'
  | 'solid'
  | 'internal'
  | 'wireframe'
  | 'highlight'
  | 'exploded'
  | 'isolated'
  | 'xray'
  | 'assembly';

export type CameraPresetId =
  | 'overview'
  | 'pylon-iso'
  | 'pylon-torque-box'
  | 'pylon-side'
  | 'wing-top'
  | 'front'
  | 'side'
  | 'aft';

export interface MaterialReference {
  material_id?: string;
  designation: string;
  type: string;
  rationale?: string;
  status: VerificationClassification;
}

export interface ConstituentPart {
  id: string;
  name: string;
  function: string;
  material: MaterialReference;
  manufacturing_process: string;
  quantity?: string;
  status: VerificationClassification;
}

export interface ComponentConnection {
  target_id: string;
  target_name: string;
  interface_type: 'Bolted lug' | 'Shear splice' | 'Fastened skin' | 'Bonded seal' | 'Thermal shield mount' | 'System ducting' | 'Structural bulkhead' | 'Pin joint' | 'Hinge / actuator' | 'Structural frame';
  description: string;
  load_transfer?: string[];
  status: VerificationClassification;
}

export interface LoadPathVector {
  from_id: string;
  to_id: string;
  load_type: 'Axial' | 'Shear' | 'Bending' | 'Torsion' | 'Thrust' | 'Vertical' | 'Side' | 'Thermal' | 'Pressure';
  description: string;
  status: VerificationClassification;
  points?: Array<[number, number, number]>;
}

export interface EngineeringReference {
  id: string;
  title: string;
  source: string;
  type: 'AMM Illustration' | 'Textbook' | 'Certification Basis' | 'Technical Paper' | 'Manufacturer Public Info' | 'Standard';
  asset_path?: string;
  note?: string;
}

export interface EngineeringRecord {
  component_id: string;
  name: string;
  short_name?: string;
  ata_chapter?: string;
  alternative_names: string[];
  category: string;
  subcategory: string;
  component_type: string;
  aircraft_location: string;
  aircraft_reference: {
    manufacturer: string;
    aircraft: string;
    configuration: string;
  };
  hierarchy: {
    parent_id: string | null;
    children: string[];
    depth: number;
  };
  engineering_description: {
    purpose: string;
    primary_functions: string[];
  };
  constituent_parts: ConstituentPart[];
  materials: MaterialReference[];
  engineering_properties: {
    load_types: string[];
    structural_role: string;
    design_philosophy?: string;
    critical_failure_modes?: string[];
    dimensions_note: string;
    mass_note: string;
  };
  connections: ComponentConnection[];
  load_paths: LoadPathVector[];
  manufacturing: {
    processes: string[];
    joining_methods: string[];
    quality_inspection?: string[];
    notes: string;
  };
  educational_content: {
    basic_explanation: string;
    engineering_explanation: string;
    advanced_explanation: string;
    engineering_significance: string;
    key_equations?: Array<{ label: string; expression: string; explanation: string }>;
    manufacturing_notes: string;
  };
  drawings?: Array<{
    title: string;
    figure_code: string;
    asset_path: string;
    caption: string;
    highlight_note: string;
  }>;
  references: EngineeringReference[];
  related_systems: string[];
  data_confidence: string;
  verification_status: VerificationClassification;
  verification_notes?: string;
}

export interface ManifestNode {
  id: string;
  name: string;
  short_name?: string;
  category: string;
  parent_id: string | null;
  geometry_key?: string;
  data_key?: string;
  assembly_group?: 'fuselage' | 'wings' | 'empennage' | 'propulsion' | 'landing-gear' | 'systems';
  is_shell?: boolean;
  explode_offset?: [number, number, number];
  default_visible?: boolean;
  status: VerificationClassification;
  mount_position?: [number, number, number];
  mount_rotation?: [number, number, number];
  mirror_x?: boolean;
  children?: ManifestNode[];
}

export interface AircraftManifest {
  aircraft_id: string;
  manufacturer: string;
  model: string;
  display_name: string;
  coordinate_convention: {
    x: string;
    y: string;
    z: string;
    origin: string;
    units: string;
    scale_status: VerificationClassification;
  };
  primary_categories: Array<{
    id: string;
    number: number;
    name: string;
    ata_chapter: string;
    description: string;
    modeled_status: 'Detailed Prototype' | 'Structural Digital Twin' | 'Planned Architecture';
  }>;
  root: ManifestNode;
}

export interface MaterialRecord {
  material_id: string;
  name: string;
  category: string;
  typical_aerospace_applications: string[];
  properties: {
    density?: { value: string; unit: string; status: VerificationClassification };
    youngs_modulus?: { value: string; unit: string; status: VerificationClassification };
    poissons_ratio?: { value: string; unit: string; status: VerificationClassification };
    yield_strength?: { value: string; unit: string; status: VerificationClassification };
    ultimate_tensile_strength?: { value: string; unit: string; status: VerificationClassification };
    shear_modulus?: { value: string; unit: string; status: VerificationClassification };
    max_service_temp?: { value: string; unit: string; status: VerificationClassification };
  };
  applicable_processes: string[];
  notes: string;
  reference: string;
}

export interface SearchResult {
  component_id: string;
  name: string;
  category: string;
  subcategory: string;
  status: VerificationClassification;
  match_fields: string[];
  score: number;
}
