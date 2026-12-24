ALTER TABLE brands ADD COLUMN logo TEXT;                  -- NULL: the name is shown instead

-- Shops that already have their catalogue. A new one gets its Logos from seed/catalogue.sql.
UPDATE brands SET logo = CASE name
  WHEN 'APC' THEN '/brand/logos/apc.svg'
  WHEN 'Aruba' THEN '/brand/logos/aruba.svg'
  WHEN 'Cisco' THEN '/brand/logos/cisco.svg'
  WHEN 'D-Link' THEN '/brand/logos/d-link.svg'
  WHEN 'Edimax' THEN '/brand/logos/edimax.webp'
  WHEN 'Grandstream' THEN '/brand/logos/grandstream.webp'
  WHEN 'Huawei' THEN '/brand/logos/huawei.webp'
  WHEN 'Kingston' THEN '/brand/logos/kingston.svg'
  WHEN 'Mercusys' THEN '/brand/logos/mercusys.webp'
  WHEN 'MikroTik' THEN '/brand/logos/mikrotik.svg'
  WHEN 'PRORACK' THEN '/brand/logos/prorack.webp'
  WHEN 'Premium-Line' THEN '/brand/logos/premium-line.webp'
  WHEN 'Prolink' THEN '/brand/logos/prolink.webp'
  WHEN 'QNAP' THEN '/brand/logos/qnap.svg'
  WHEN 'Ruijie' THEN '/brand/logos/ruijie.svg'
  WHEN 'TP-Link' THEN '/brand/logos/tp-link.svg'
  WHEN 'Tapo' THEN '/brand/logos/tapo.svg'
  WHEN 'Tenda' THEN '/brand/logos/tenda.webp'
  WHEN 'UGREEN' THEN '/brand/logos/ugreen.webp'
  WHEN 'Ubiquiti' THEN '/brand/logos/ubiquiti.svg'
  WHEN 'WD' THEN '/brand/logos/wd.svg'
  WHEN 'ZKTeco' THEN '/brand/logos/zkteco.webp'
END;
UPDATE catalogue_version SET version = version + 1;
