const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/env');
const path = require('path');

const s3Client = new S3Client({
  region: config.AWS.REGION,
  credentials: {
    accessKeyId: config.AWS.ACCESS_KEY_ID,
    secretAccessKey: config.AWS.SECRET_ACCESS_KEY,
  },
});

const uploadFileToS3 = async (file) => {
  const extension = path.extname(file.originalname);
  const fileName = `notes/${uuidv4()}${extension}`;
  
  const command = new PutObjectCommand({
    Bucket: config.AWS.S3_BUCKET_NAME,
    Key: fileName,
    Body: file.buffer,
    ContentType: file.mimetype,
  });

  await s3Client.send(command);
  
  // Return the key for generating pre-signed URLs later
  return fileName;
};

const getFileSignedUrl = async (key, expiresIn = 3600) => {
  const command = new GetObjectCommand({
    Bucket: config.AWS.S3_BUCKET_NAME,
    Key: key,
  });
  
  const url = await getSignedUrl(s3Client, command, { expiresIn });
  return url;
};

module.exports = {
  uploadFileToS3,
  getFileSignedUrl,
};
