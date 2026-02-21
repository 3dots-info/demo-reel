import multer from "multer";

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "./public/temp");
    },
    filename: function (req, file, cb) {
        cb(null, `${file.originalname}-${Date.now()}`);
    }
});

export const upload = multer({ storage });
export const multiUpload = upload.array("videos");
export const thumbnailUpload = upload.fields([{ name: "thumbnail", maxCount: 1 }, { name: "creator_thumbnail", maxCount: 1 }]);
export const uploadStoryPlaylistFiles = (req, res, next) => {
    // Dynamically generate the fields
    const fields = [
        { name: "thumbnail", maxCount: 1 }, // Cover image
        ...Array.from({ length: 11 }).map((_, index) => ({
            name: `stories[${index}][thumbnail]`,
            maxCount: 1
        }))
    ];

    const dynamicUpload = upload.fields(fields);
    dynamicUpload(req, res, next); // Call the next middleware after uploading
};
