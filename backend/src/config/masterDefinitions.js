
// backend/src/config/masterDefinitions.js

// Only fixed, developer-defined SQL identifiers are used in queries.
// Request data is always passed as SQL parameters.

const definitions = {
  // ============================================
  // GROUP MASTER
  // ============================================
  groups: {
    table: "dbo.item_groups",
    id: "item_group_id",
    code: "group_code",
    name: "group_name",

    fields: [
      "group_code",
      "group_name"
    ],

    required: [
      "group_code",
      "group_name"
    ],

    search: [
      "group_code",
      "group_name"
    ]
  },

  // ============================================
  // RANGE MASTER
  // ============================================
  ranges: {
    table: "dbo.ranges",
    id: "range_id",
    code: "range_code",
    name: "range_name",

    fields: [
      "range_code",
      "range_name",
      "description",
      "skiving_rate_per_piece",
      "splitting_rate_per_piece",
      "clicking_rate_per_piece",
      "embossing_rate_per_piece",
      "lining_rate_per_piece",
      "stitching_rate_per_piece",
      "finishing_rate_per_piece",
      "cutting_rate_per_part",
      "gulche_khurpa_rate",
      "final_cutting_rate"
    ],

    required: [
      "range_code",
      "range_name"
    ],

    search: [
      "range_code",
      "range_name",
      "description"
    ],

    fieldTypes: {
      skiving_rate_per_piece: "Decimal",
      splitting_rate_per_piece: "Decimal",
      clicking_rate_per_piece: "Decimal",
      embossing_rate_per_piece: "Decimal",
      lining_rate_per_piece: "Decimal",
      stitching_rate_per_piece: "Decimal",
      finishing_rate_per_piece: "Decimal",
      cutting_rate_per_part: "Decimal",
      gulche_khurpa_rate: "Decimal",
      final_cutting_rate: "Decimal"
    }
  },

  // ============================================
  // CATEGORY MASTER
  // ============================================
  categories: {
    table: "dbo.categories",
    id: "category_id",
    code: "category_code",
    name: "category_name",

    fields: [
      "category_code",
      "category_name",
      "description"
    ],

    required: [
      "category_code",
      "category_name"
    ],

    search: [
      "category_code",
      "category_name",
      "description"
    ]
  },

  // ============================================
  // COLOUR MASTER
  // ============================================
  colors: {
    table: "dbo.colours",
    id: "colour_id",
    code: "colour_code",
    name: "colour_name",

    fields: [
      "colour_code",
      "colour_name"
    ],

    required: [
      "colour_code",
      "colour_name"
    ],

    search: [
      "colour_code",
      "colour_name"
    ]
  },

  // ============================================
  // MATERIAL MASTER
  // ============================================
  materials: {
    table: "dbo.materials",
    id: "material_id",
    idType: "BigInt",

    code: "item_code",
    name: "item_name",

    fields: [
      "item_code",
      "item_name",
      "reference",
      "item_type_id",
      "item_group_id",
      "category_id",
      "location_id",
      "colour_id",
      "uom_id",
      "packaging_id",
      "area_sq_inch",
      "length_value",
      "opening_stock",
      "opening_rate",
      "opening_value",
      "item_rate",
      "gst_percent",
      "min_stock_level",
      "max_stock_level",
      "wastage_percent",
      "reorder_level",
      "last_purchase_date",
      "last_consumption_date",
      "item_specification",
      "hsn_code",
      "narration",
      "picture_path",
      "is_active"
    ],

    required: [
      "item_code",
      "item_name"
    ],

    search: [
      "item_code",
      "item_name",
      "reference",
      "hsn_code",
      "narration"
    ],

    fieldTypes: {
      item_type_id: "Int",
      item_group_id: "Int",
      category_id: "Int",
      location_id: "Int",
      colour_id: "Int",
      uom_id: "Int",
      packaging_id: "Int",

      area_sq_inch: "Decimal",
      length_value: "Decimal",
      opening_stock: "Decimal",
      opening_rate: "Decimal",
      opening_value: "Decimal",
      item_rate: "Decimal",
      gst_percent: "Decimal",
      min_stock_level: "Decimal",
      max_stock_level: "Decimal",
      wastage_percent: "Decimal",
      reorder_level: "Decimal",

      last_purchase_date: "Date",
      last_consumption_date: "Date",

      is_active: "Bit"
    }
  },

  // ============================================
  // STYLE MASTER
  // ============================================
  styles: {
    table: "dbo.styles",
    id: "style_id",
    idType: "BigInt",

    code: "style_code",
    name: "style_name",

    fields: [
      "style_code",
      "style_name",
      "article",
      "range_id",
      "category_id",
      "colour_id",
      "description",
      "is_active"
    ],

    required: [
      "style_code",
      "style_name"
    ],

    search: [
      "style_code",
      "style_name",
      "article",
      "description"
    ],

    fieldTypes: {
      range_id: "Int",
      category_id: "Int",
      colour_id: "Int",
      is_active: "Bit"
    }
  },

  // ============================================
  // DIVISION MASTER
  // ============================================
  divisions: {
    table: "dbo.divisions",
    id: "division_id",

    code: "division_code",
    name: "division_name",

    fields: [
      "division_code",
      "division_name",
      "address"
    ],

    required: [
      "division_code",
      "division_name"
    ],

    search: [
      "division_code",
      "division_name",
      "address"
    ]
  },

  // ============================================
  // BUYER MASTER
  // ============================================
  
buyers: {
  table: "dbo.buyers",
  id: "buyer_id",

  code: "buyer_code",
  name: "buyer_name",

  fields: [
    "buyer_code",
    "buyer_name",
    "contact_person",
    "phone",
    "email",
    "billing_address",
    "delivery_address",
    "gstin",
    "payment_terms",
    "is_active"
  ],

  required: [
    "buyer_code",
    "buyer_name"
  ],

  search: [
    "buyer_code",
    "buyer_name",
    "contact_person",
    "phone",
    "email",
    "gstin"
  ],

  fieldTypes: {
    is_active: "Bit"
  }
},


  // ============================================
  // SUPPLIER MASTER
  // ============================================
  suppliers: {
    table: "dbo.suppliers",
    id: "supplier_id",

    code: "supplier_code",
    name: "supplier_name",

    fields: [
      "supplier_code",
      "supplier_name",
      "address",
      "remark",
      "vat_no",
      "pan_no",
      "gstin",
      "state_code",
      "phone",
      "mobile_no",
      "fax_no",
      "email",
      "web_site",
      "contact_person",
      "payment_terms",
      "is_active"
    ],

    required: [
      "supplier_code",
      "supplier_name"
    ],

    search: [
      "supplier_code",
      "supplier_name",
      "gstin",
      "phone",
      "mobile_no",
      "email",
      "contact_person",
      "pan_no"
    ],

    fieldTypes: {
      is_active: "Bit"
    }
  },

  // ============================================
  // CONTRACTOR MASTER
  // ============================================
  contractors: {
    table: "dbo.contractors",
    id: "contractor_id",

    code: "contractor_code",
    name: "contractor_name",

    fields: [
      "contractor_code",
      "contractor_name",
      "address"
    ],

    required: [
      "contractor_code",
      "contractor_name"
    ],

    search: [
      "contractor_code",
      "contractor_name",
      "address"
    ]
  }
};

export default definitions;
