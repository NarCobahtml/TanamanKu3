import { normalizePlantAssetUrl } from '@/lib/utils';
import { SCAN_CONTENT, type ScanClass } from '@/features/scan/scan-content';

export interface ScanHistoryItem {
  id: string;
  plant: string;
  disease: string;
  date: string;
  accuracy: number;
  status: 'sehat' | 'terinfeksi';
  photo?: string;
  createdAt: string;
}

export function formatScanRecord(record: {
  id: string;
  createdAt: Date;
  confidence: number | null;
  imageUrl: string;
  plant?: { name: string } | null;
  disease?: { name: string; plantType: string | null; scientificName: string | null } | null;
}): ScanHistoryItem {
  const plantName =
    record.plant?.name ||
    record.disease?.plantType ||
    'Tanaman';

  const diseaseName = record.disease?.name || 'Sehat, tidak ada gejala';
  const lowerDisease = diseaseName.toLowerCase();
  const isHealthy =
    lowerDisease.includes('sehat') ||
    lowerDisease.includes('tidak ada patogen') ||
    lowerDisease.includes('healthy');

  const rawConfidence = record.confidence ?? 0.95;
  const accuracy = Math.round(rawConfidence > 1 ? rawConfidence : rawConfidence * 100);

  const dateObj = new Date(record.createdAt);
  const day = String(dateObj.getDate()).padStart(2, '0');
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const year = dateObj.getFullYear();
  const dateFormatted = `${day}.${month}.${year}`;

  return {
    id: record.id,
    plant: plantName,
    disease: diseaseName,
    date: dateFormatted,
    accuracy,
    status: isHealthy ? 'sehat' : 'terinfeksi',
    photo: normalizePlantAssetUrl(record.imageUrl),
    createdAt: record.createdAt.toISOString(),
  };
}

export function resolveDiseaseForClass(className: string) {
  const content = SCAN_CONTENT[className as ScanClass];
  if (!content) {
    return {
      id: `disease-${className.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: className,
      scientificName: null,
      description: 'Hasil deteksi scan AI',
      treatment: 'Pantau perkembangan tanaman.',
      prevention: 'Lakukan perawatan rutin.',
      plantType: 'Tanaman',
    };
  }

  const idMap: Record<ScanClass, string> = {
    'Apple___Black_rot': 'disease-apple-black-rot',
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot': 'disease-corn-gray-leaf-spot',
    'Apple___healthy': 'disease-apple-healthy',
    'Corn_(maize)___healthy': 'disease-corn-healthy',
  };

  return {
    id: idMap[className as ScanClass] || `disease-${className.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: content.label,
    scientificName: content.latin,
    description: content.aiAnalysis,
    treatment: JSON.stringify(content.treatments),
    prevention: content.headline,
    plantType: content.crop,
  };
}
