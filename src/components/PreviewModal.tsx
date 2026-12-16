import { Download, ExternalLink } from 'lucide-react';
import { publicFileUrl } from '@/lib/db';
import type { Category, Resource } from '@/lib/types';
import { Modal, ModalBody } from './Modal';

interface PreviewModalProps {
  resource: Resource | null;
  categories: Category[];
  onClose: () => void;
}

export function PreviewModal({ resource, categories, onClose }: PreviewModalProps) {
  if (!resource) return null;
  const cat = categories.find((c) => c.id === resource.category_id);

  return (
    <Modal title={resource.title} onClose={onClose}>
      <ModalBody>
        <div className="flex flex-wrap gap-2">
          {cat && <span className="slot-chip">{cat.label}</span>}
          {resource.term && <span className="tag-chip">{resource.term}</span>}
          {resource.source_type && <span className="tag-chip">{resource.source_type}</span>}
          {resource.contributor && <span className="tag-chip">بمساهمة: {resource.contributor}</span>}
        </div>
        {resource.content && <div className="request-content-box" style={{ minHeight: 100 }}>{resource.content}</div>}
        {resource.file_path && (
          <a
            href={publicFileUrl('course-files', resource.file_path)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary w-full"
          >
            <span>فتح وتحميل الملف ({resource.file_name})</span>
            <Download size={16} />
          </a>
        )}
        {resource.url && (
          <a href={resource.url} target="_blank" rel="noopener noreferrer" className="btn btn-soft w-full">
            <span>فتح الرابط الخارجي</span>
            <ExternalLink size={15} />
          </a>
        )}
        {!resource.file_path && !resource.url && !resource.content && (
          <div className="hint-box">لا يوجد محتوى أو ملف مرتبط بهذه التجميعة بعد.</div>
        )}
      </ModalBody>
    </Modal>
  );
}
