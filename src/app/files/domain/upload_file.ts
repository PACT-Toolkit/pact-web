import { postFiles, postFilesIdConfirm } from '@/src/__codegen__/rest/files';

export type UploadFileFailureStep = 'presign' | 'put' | 'confirm';

export interface UploadFileFailure {
  step: UploadFileFailureStep;
  status: number;
}

export type UploadFileResult =
  { ok: true; fileId: string } | { ok: false; failure: UploadFileFailure };

export async function uploadFile(file: File): Promise<UploadFileResult> {
  const presign = await postFiles({
    filename: file.name,
    contentType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    purpose: 'attachment',
  });
  if (presign.status !== 201) {
    return { ok: false, failure: { step: 'presign', status: presign.status } };
  }
  const { fileId, uploadUrl } = presign.data;
  if (!fileId || !uploadUrl) {
    return { ok: false, failure: { step: 'presign', status: presign.status } };
  }

  const put = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!put.ok) {
    return { ok: false, failure: { step: 'put', status: put.status } };
  }

  const confirm = await postFilesIdConfirm(fileId);
  if (confirm.status !== 200) {
    return { ok: false, failure: { step: 'confirm', status: confirm.status } };
  }

  return { ok: true, fileId };
}
