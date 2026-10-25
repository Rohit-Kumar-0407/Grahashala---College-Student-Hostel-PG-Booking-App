const categoryData = [
  {
    name: 'Smartphones',
    slug: 'smartphones',
    description: 'Flagship, mid-range and budget smartphones with top cameras and performance',
    icon: 'Smartphone',
    groups: [
      {
        name: 'Display',
        order: 1,
        fields: [
          { key: 'display_size', label: 'Screen Size', type: 'text', unit: 'inches', filterable: true, showOnCard: true, order: 1 },
          { key: 'display_type', label: 'Panel Type', type: 'select', options: ['AMOLED', 'Super AMOLED', 'OLED', 'IPS LCD', 'LTPO AMOLED'], filterable: true, order: 2 },
          { key: 'refresh_rate', label: 'Refresh Rate', type: 'select', options: ['60Hz', '90Hz', '120Hz', '144Hz', '165Hz'], filterable: true, showOnCard: true, order: 3 },
          { key: 'resolution', label: 'Resolution', type: 'text', order: 4 },
          { key: 'peak_brightness', label: 'Peak Brightness', type: 'number', unit: 'nits', filterable: true, order: 5 },
        ],
      },
      {
        name: 'Performance',
        order: 2,
        fields: [
          { key: 'chipset', label: 'Processor', type: 'text', filterable: true, showOnCard: true, order: 1 },
          { key: 'ram', label: 'RAM', type: 'select', options: ['4GB', '6GB', '8GB', '12GB', '16GB', '24GB'], filterable: true, showOnCard: true, order: 2 },
          { key: 'storage', label: 'Storage', type: 'select', options: ['64GB', '128GB', '256GB', '512GB', '1TB'], filterable: true, order: 3 },
        ],
      },
      {
        name: 'Camera',
        order: 3,
        fields: [
          { key: 'rear_camera', label: 'Rear Setup', type: 'text', showOnCard: true, order: 1 },
          { key: 'front_camera', label: 'Selfie Camera', type: 'text', order: 2 },
          { key: 'video_recording', label: 'Video Capability', type: 'text', order: 3 },
        ],
      },
      {
        name: 'Battery & Charging',
        order: 4,
        fields: [
          { key: 'battery_capacity', label: 'Battery', type: 'number', unit: 'mAh', filterable: true, showOnCard: true, order: 1 },
          { key: 'charging_speed', label: 'Charging Speed', type: 'number', unit: 'W', filterable: true, order: 2 },
          { key: 'wireless_charging', label: 'Wireless Charging', type: 'boolean', filterable: true, order: 3 },
        ],
      },
      {
        name: 'Build & Connectivity',
        order: 5,
        fields: [
          { key: 'weight', label: 'Weight', type: 'number', unit: 'g', order: 1 },
          { key: 'ip_rating', label: 'IP Water Resistance', type: 'select', options: ['IP54', 'IP65', 'IP67', 'IP68'], filterable: true, order: 2 },
          { key: '5g_support', label: '5G Bands', type: 'boolean', filterable: true, order: 3 },
        ],
      },
    ],
  },
  {
    name: 'Laptops',
    slug: 'laptops',
    description: 'Ultrabooks, creator workstations, and high-performance gaming laptops',
    icon: 'Laptop',
    groups: [
      {
        name: 'Performance',
        order: 1,
        fields: [
          { key: 'processor', label: 'Processor', type: 'text', filterable: true, showOnCard: true, order: 1 },
          { key: 'gpu', label: 'Graphics Card', type: 'text', filterable: true, showOnCard: true, order: 2 },
          { key: 'ram', label: 'RAM', type: 'select', options: ['8GB', '16GB', '24GB', '32GB', '64GB'], filterable: true, showOnCard: true, order: 3 },
          { key: 'storage', label: 'Storage', type: 'select', options: ['512GB SSD', '1TB SSD', '2TB SSD'], filterable: true, order: 4 },
        ],
      },
      {
        name: 'Display',
        order: 2,
        fields: [
          { key: 'display_size', label: 'Screen Size', type: 'text', unit: 'inches', filterable: true, showOnCard: true, order: 1 },
          { key: 'panel_type', label: 'Panel Type', type: 'select', options: ['IPS', 'OLED', 'Mini-LED', 'Retina'], filterable: true, order: 2 },
          { key: 'refresh_rate', label: 'Refresh Rate', type: 'select', options: ['60Hz', '120Hz', '144Hz', '165Hz', '240Hz'], filterable: true, order: 3 },
          { key: 'resolution', label: 'Resolution', type: 'text', order: 4 },
        ],
      },
      {
        name: 'Battery & Portability',
        order: 3,
        fields: [
          { key: 'battery_life', label: 'Battery Life', type: 'text', unit: 'hours', order: 1 },
          { key: 'weight', label: 'Weight', type: 'number', unit: 'kg', filterable: true, order: 2 },
          { key: 'os', label: 'Operating System', type: 'select', options: ['macOS', 'Windows 11 Home', 'Windows 11 Pro'], filterable: true, order: 3 },
        ],
      },
      {
        name: 'Usage Category',
        order: 4,
        fields: [
          { key: 'best_for', label: 'Best For', type: 'select', options: ['Student', 'Creator', 'Gaming', 'Business', 'Everyday'], filterable: true, showOnCard: true, order: 1 },
        ],
      },
    ],
  },
  {
    name: 'Tablets',
    slug: 'tablets',
    description: 'Versatile tablets for productivity, digital art, study, and media consumption',
    icon: 'Tablet',
    groups: [
      {
        name: 'Display',
        order: 1,
        fields: [
          { key: 'display_size', label: 'Screen Size', type: 'text', unit: 'inches', filterable: true, showOnCard: true, order: 1 },
          { key: 'panel_type', label: 'Panel Type', type: 'select', options: ['Liquid Retina', 'Dynamic AMOLED 2X', 'LCD', 'OLED'], filterable: true, order: 2 },
          { key: 'refresh_rate', label: 'Refresh Rate', type: 'select', options: ['60Hz', '90Hz', '120Hz', '144Hz'], filterable: true, order: 3 },
        ],
      },
      {
        name: 'Performance',
        order: 2,
        fields: [
          { key: 'chipset', label: 'Processor', type: 'text', filterable: true, showOnCard: true, order: 1 },
          { key: 'ram', label: 'RAM', type: 'select', options: ['6GB', '8GB', '12GB', '16GB'], filterable: true, order: 2 },
          { key: 'storage', label: 'Storage', type: 'select', options: ['128GB', '256GB', '512GB', '1TB'], filterable: true, order: 3 },
        ],
      },
      {
        name: 'Accessories & Connectivity',
        order: 3,
        fields: [
          { key: 'stylus_support', label: 'Stylus Support', type: 'boolean', filterable: true, showOnCard: true, order: 1 },
          { key: 'keyboard_support', label: 'Keyboard Support', type: 'boolean', order: 2 },
          { key: 'cellular', label: 'Cellular / 5G Option', type: 'boolean', filterable: true, order: 3 },
          { key: 'battery_capacity', label: 'Battery Capacity', type: 'number', unit: 'mAh', order: 4 },
        ],
      },
    ],
  },
  {
    name: 'TVs',
    slug: 'tvs',
    description: '4K & 8K Smart TVs with immersive OLED, QLED, and Mini-LED displays',
    icon: 'Tv',
    groups: [
      {
        name: 'Display & Picture',
        order: 1,
        fields: [
          { key: 'screen_size', label: 'Screen Size', type: 'select', options: ['43 inches', '50 inches', '55 inches', '65 inches', '75 inches'], filterable: true, showOnCard: true, order: 1 },
          { key: 'panel_type', label: 'Panel Type', type: 'select', options: ['OLED', 'QLED', 'Neo QLED', 'Mini-LED', 'LED'], filterable: true, showOnCard: true, order: 2 },
          { key: 'resolution', label: 'Resolution', type: 'select', options: ['4K Ultra HD', '8K Ultra HD', 'Full HD'], filterable: true, order: 3 },
          { key: 'refresh_rate', label: 'Refresh Rate', type: 'select', options: ['60Hz', '120Hz', '144Hz'], filterable: true, showOnCard: true, order: 4 },
          { key: 'hdr_formats', label: 'HDR Formats', type: 'text', order: 5 },
        ],
      },
      {
        name: 'Audio & Smart Features',
        order: 2,
        fields: [
          { key: 'audio_output', label: 'Audio Output', type: 'number', unit: 'W', order: 1 },
          { key: 'dolby_atmos', label: 'Dolby Atmos', type: 'boolean', filterable: true, order: 2 },
          { key: 'smart_os', label: 'Smart OS', type: 'select', options: ['Google TV', 'webOS', 'Tizen', 'Android TV', 'Fire TV'], filterable: true, order: 3 },
        ],
      },
      {
        name: 'Connectivity & Gaming',
        order: 3,
        fields: [
          { key: 'hdmi_ports', label: 'HDMI Ports Count', type: 'number', order: 1 },
          { key: 'hdmi_2_1', label: 'HDMI 2.1 (4K 120Hz)', type: 'boolean', filterable: true, order: 2 },
          { key: 'usb_ports', label: 'USB Ports', type: 'number', order: 3 },
        ],
      },
    ],
  },
];

module.exports = categoryData;
