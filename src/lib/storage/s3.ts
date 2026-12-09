import { AwsClient } from "aws4fetch";
import { getServerEnv, isStorageConfigured } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";
import type { StoragePrefixCategory } from "@/types/database";

const PREFIX_MAP: Record<StoragePrefixCategory, string> = {
  original_audio: "original-audio",
  streaming_audio: "streaming-audio",
  artwork: "artwork",
  artist_photo: "artist-photos",
  comparison_audio: "comparison-audio",
  waveform_data: "waveform-data",
  temp_upload: "temp-uploads",
};

function createS3Client() {
  const env = getServerEnv();
  if (!isStorageConfigured()) {
    throw new Error("Object storage credentials are not configured.");
  }
  return {
    client: new AwsClient({
      accessKeyId: env.s3AccessKeyId,
      secretAccessKey: env.s3SecretAccessKey,
      service: "s3",
      region: env.s3Region || "auto",
    }),
    endpoint: env.s3Endpoint.replace(/\/+$/, ""),
    bucket: env.s3Bucket,
    provider: env.storageProvider,
  };
}

function buildObjectUrl(endpoint: string, bucket: string, objectKey: string): string {
  const cleanKey = objectKey
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `${endpoint}/${bucket}/${cleanKey}`;
}

export function buildStorageObjectKey(params: {
  prefixCategory: StoragePrefixCategory;
  safeFilename: string;
  objectId: string;
}): string {
  const prefix = PREFIX_MAP[params.prefixCategory];
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${prefix}/${ym}/${params.objectId}-${params.safeFilename}`;
}

export function isCategoryPubliclyAccessible(category: StoragePrefixCategory): boolean {
  return category !== "original_audio" && category !== "temp_upload";
}

export async function signPutObjectUrl(params: {
  objectKey: string;
  contentType: string;
  expiresSeconds?: number;
}): Promise<string> {
  const { client, endpoint, bucket } = createS3Client();
  const url = new URL(buildObjectUrl(endpoint, bucket, params.objectKey));
  url.searchParams.set("X-Amz-Expires", String(params.expiresSeconds ?? 900));

  const signed = await client.sign(
    new Request(url.toString(), {
      method: "PUT",
      headers: {
        "Content-Type": params.contentType,
      },
    }),
    { aws: { signQuery: true } }
  );
  return signed.url;
}

export async function signGetObjectUrl(params: {
  objectKey: string;
  expiresSeconds?: number;
  responseContentType?: string;
}): Promise<string> {
  const { client, endpoint, bucket } = createS3Client();
  const url = new URL(buildObjectUrl(endpoint, bucket, params.objectKey));
  url.searchParams.set("X-Amz-Expires", String(params.expiresSeconds ?? 600));
  if (params.responseContentType) {
    url.searchParams.set("response-content-type", params.responseContentType);
  }
  // Streaming-only: never force attachment disposition
  url.searchParams.set("response-content-disposition", "inline");

  const signed = await client.sign(new Request(url.toString(), { method: "GET" }), {
    aws: { signQuery: true },
  });
  return signed.url;
}

export async function initiateMultipartUpload(params: {
  objectKey: string;
  contentType: string;
}): Promise<{ uploadId: string }> {
  const { client, endpoint, bucket } = createS3Client();
  const url = `${buildObjectUrl(endpoint, bucket, params.objectKey)}?uploads`;

  const res = await client.fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": params.contentType,
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to initiate multipart upload (${res.status}): ${body.slice(0, 200)}`);
  }

  const xml = await res.text();
  const match = xml.match(/<UploadId>([^<]+)<\/UploadId>/);
  if (!match?.[1]) {
    throw new Error("Storage provider did not return a multipart UploadId.");
  }
  return { uploadId: match[1] };
}

export async function signUploadPartUrl(params: {
  objectKey: string;
  uploadId: string;
  partNumber: number;
  expiresSeconds?: number;
}): Promise<string> {
  const { client, endpoint, bucket } = createS3Client();
  const url = new URL(buildObjectUrl(endpoint, bucket, params.objectKey));
  url.searchParams.set("partNumber", String(params.partNumber));
  url.searchParams.set("uploadId", params.uploadId);
  url.searchParams.set("X-Amz-Expires", String(params.expiresSeconds ?? 900));

  const signed = await client.sign(new Request(url.toString(), { method: "PUT" }), {
    aws: { signQuery: true },
  });
  return signed.url;
}

export async function completeMultipartUpload(params: {
  objectKey: string;
  uploadId: string;
  parts: Array<{ partNumber: number; etag: string }>;
}): Promise<void> {
  const { client, endpoint, bucket } = createS3Client();
  const url = new URL(buildObjectUrl(endpoint, bucket, params.objectKey));
  url.searchParams.set("uploadId", params.uploadId);

  const sortedParts = [...params.parts].sort((a, b) => a.partNumber - b.partNumber);
  const partsXml = sortedParts
    .map((p) => {
      const cleanEtag = p.etag.replace(/"/g, "");
      return `<Part><PartNumber>${p.partNumber}</PartNumber><ETag>"${escapeHtml(cleanEtag)}"</ETag></Part>`;
    })
    .join("");

  const body = `<CompleteMultipartUpload>${partsXml}</CompleteMultipartUpload>`;
  const res = await client.fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/xml" },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to complete multipart upload (${res.status}): ${errText.slice(0, 200)}`);
  }
}

export async function abortMultipartUpload(params: {
  objectKey: string;
  uploadId: string;
}): Promise<void> {
  const { client, endpoint, bucket } = createS3Client();
  const url = new URL(buildObjectUrl(endpoint, bucket, params.objectKey));
  url.searchParams.set("uploadId", params.uploadId);

  const res = await client.fetch(url.toString(), { method: "DELETE" });
  if (!res.ok && res.status !== 404) {
    const errText = await res.text();
    throw new Error(`Failed to abort multipart upload (${res.status}): ${errText.slice(0, 200)}`);
  }
}

export async function headStorageObject(objectKey: string): Promise<{
  exists: boolean;
  contentLength: number;
  contentType: string | null;
  etag: string | null;
}> {
  const { client, endpoint, bucket } = createS3Client();
  const url = buildObjectUrl(endpoint, bucket, objectKey);
  const res = await client.fetch(url, { method: "HEAD" });
  if (res.status === 404) {
    return { exists: false, contentLength: 0, contentType: null, etag: null };
  }
  if (!res.ok) {
    throw new Error(`HEAD object failed (${res.status})`);
  }
  return {
    exists: true,
    contentLength: Number(res.headers.get("content-length") || 0),
    contentType: res.headers.get("content-type"),
    etag: res.headers.get("etag"),
  };
}

export async function deleteStorageObject(objectKey: string): Promise<void> {
  const { client, endpoint, bucket } = createS3Client();
  const url = buildObjectUrl(endpoint, bucket, objectKey);
  const res = await client.fetch(url, { method: "DELETE" });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Delete object failed (${res.status})`);
  }
}

export async function fetchStorageObjectRange(params: {
  objectKey: string;
  rangeHeader?: string | null;
}): Promise<Response> {
  const { client, endpoint, bucket } = createS3Client();
  const url = buildObjectUrl(endpoint, bucket, params.objectKey);
  const headers: HeadersInit = {};
  if (params.rangeHeader) {
    headers["Range"] = params.rangeHeader;
  }
  return client.fetch(url, { method: "GET", headers });
}

export function getRecommendedStorageCorsJson(allowedOrigin: string) {
  return [
    {
      AllowedOrigins: [allowedOrigin, "http://localhost:3000"],
      AllowedMethods: ["GET", "HEAD", "PUT", "POST", "DELETE"],
      AllowedHeaders: ["*"],
      ExposeHeaders: ["ETag", "Accept-Ranges", "Content-Range", "Content-Length", "Content-Type"],
      MaxAgeSeconds: 3600,
    },
  ];
}
