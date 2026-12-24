'use strict'
const { v4: uuidv4 } = require('uuid');
const _ = require('lodash');
const fs = require('fs');
const constants = require('../../config/constants');

class FileHandler {

    static async doUpload(fileObject, destination_upload_path = 'uploads/', resize = true) {
        let supportDrivers = ['local', 's3'];
        if (supportDrivers.indexOf(constants.FILE_SYSTEM) == -1) {
            throw new Error('File upload driver ' + process.env.FILESYSTEM + ' is not supported');
            return;
        }
        if (constants.FILE_SYSTEM == 'local') {
            return await this.uploadFileInLocal(fileObject, destination_upload_path, resize);
        } else {
            return await this.uploadFileInS3(fileObject, destination_upload_path, resize);
        }
    }

    static getFileExtension(mimetype) {
        // Handle special mimetypes
        const mimeToExt = {
            'image/svg+xml': 'svg',
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/gif': 'gif',
            'image/webp': 'webp',
            'application/pdf': 'pdf',
            'video/mp4': 'mp4',
            'video/quicktime': 'mov'
        };

        if (mimeToExt[mimetype]) {
            return mimeToExt[mimetype];
        }

        // Fallback: extract from mimetype
        const subtype = mimetype.split('/');
        let ext = subtype[subtype.length - 1];
        // Remove +xml or other suffixes
        if (ext.includes('+')) {
            ext = ext.split('+')[0];
        }
        return ext;
    }

    static async uploadFileInLocal(fileObject, destination_upload_path, resize) {
        // Ensure destination_upload_path is a valid string
        if (typeof destination_upload_path === 'object' && destination_upload_path !== null) {
            // Extract string value from object if possible
            destination_upload_path = destination_upload_path.path ||
                                      destination_upload_path.value ||
                                      destination_upload_path.name ||
                                      'uploads';
        }
        if (typeof destination_upload_path !== 'string' || !destination_upload_path) {
            destination_upload_path = 'uploads';
        }

        const original_destination_upload_path = "uploads/" + destination_upload_path + "/";
        if (!fs.existsSync(original_destination_upload_path)) {
            fs.mkdirSync(original_destination_upload_path, { recursive: true });
        }
        if (!Array.isArray(fileObject)) {
            const ext = this.getFileExtension(fileObject.mimetype);
            let filename = `${uuidv4()}.${ext}`;
            fs.writeFileSync(original_destination_upload_path + filename, fileObject.buffer);

            return destination_upload_path + "/" + filename;
        } else {
            //multiple file upload
            let file_data = [];
            let files = fileObject;
            for (var i = 0; i < files.length; i++) {
                const ext = this.getFileExtension(files[i].mimetype);
                let filename = `${uuidv4()}.${ext}`;
                fs.writeFileSync(original_destination_upload_path + filename, files[i].buffer);

                file_data.push(destination_upload_path + "/" + filename);
            }
            return file_data;
        }


    }

    static async makeDirectory(dir = '') {
        if (!dir) return;
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    }
}
module.exports = FileHandler
