/** The requirements document of a project (GET /projects/{projectId}/requirements-document, F1). */

/** The file formats the document can be exported in. */
export type RequirementsDocumentFormat = 'docx' | 'pdf';

/** The layouts of the document: the standard one, or the numbered sections of ISO/IEC/IEEE 29148. */
export type RequirementsDocumentTemplate = 'standard' | 'iso29148';

/** What the analyst chose in the export dialog. */
export interface RequirementsDocumentOptions {
  format: RequirementsDocumentFormat;
  /** The layout of the document. */
  template: RequirementsDocumentTemplate;
  /** Whether each story carries the quotes of the meetings it comes from. */
  includeSources: boolean;
  /** Language of the fixed texts of the document: `es` or `en`. */
  language: 'es' | 'en';
}

/** The file the API answered, ready to be saved. */
export interface DownloadedDocument {
  blob: Blob;
  filename: string;
}
