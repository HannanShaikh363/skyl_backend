const multer = require("multer");
const fs = require("fs");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = req.folder || "general";

    // ✅ Special handling for orders
    if (folder === "order") {
      let subfolder = "others";
      if (file.fieldname.includes("design")) subfolder = "design";
      else if (file.fieldname.includes("chart")) subfolder = "chart";
      else if (file.fieldname.includes("techpack")) subfolder = "techpack";
       else if (file.fieldname.includes("video  ")) subfolder = "video  ";

      // ✅ Final path like: public/order/design
      folder = path.join("order", subfolder);
    }

    // ✅ For ECR uploads (special case)
    if (file.fieldname === "ecr") {
      folder = "user";
    }

    const uploadPath = path.join(__dirname, "..", "..", "public", folder);
    fs.mkdir(uploadPath, { recursive: true }, (err) => {
      if (err) return cb(err, uploadPath);
      cb(null, uploadPath);
    });
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
fileFilter: (req, file, cb) => {
  // ✅ Base allowed file types (for non-order uploads)
  let allowed = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "application/pdf" // ✅ PDF allowed globally
  ];

  // ✅ Detect order upload
  const isOrderUpload = req.folder === "order";

  // ✅ Allow additional types only for order design files
  if (isOrderUpload && file.fieldname.includes("design")) {
    allowed.push(
      "image/vnd.adobe.photoshop", // PSD
      "image/svg+xml",
      "application/postscript",    // AI
      "application/illustrator"    // AI alt
    );
  }

  // ✅ Validate mimetype
  if (!allowed.includes(file.mimetype)) {
    const message =
      isOrderUpload && file.fieldname.includes("design")
        ? "Invalid file type. Only JPG, PNG, WEBP, SVG, PDF, AI, and PSD are allowed for order design uploads."
        : isOrderUpload
        ? "Invalid file type. Only JPG, PNG, WEBP, and PDF are allowed for order files (chart, techpack, others)."
        : "Invalid file type. Only JPG, PNG, WEBP, and PDF are allowed.";
    return cb(new Error(message), false);
  }

  cb(null, true);
},

});
const videoUpload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit for videos
  fileFilter: (req, file, cb) => {
    const allowed = [
      "video/mp4",
      "video/mpeg",
      "video/ogg",
      "video/webm",
      "video/quicktime", // for .mov files
    ];

    if (!allowed.includes(file.mimetype)) {
      return cb(
        new Error(
          "Invalid video format. Only MP4, MPEG, OGG, WEBM, and MOV are allowed."
        ),
        false
      );
    }
    cb(null, true);
  },
});

// ✅ Multer error handler wrapper
const handleMulterError =
  (uploadMiddleware, isSingle = false) => (req, res, next) => {
    uploadMiddleware(req, res, function (err) {
      if (err instanceof multer.MulterError) {
        let message = "File upload error.";
        if (err.code === "LIMIT_FILE_SIZE")
          message = "File too large. Max 10MB allowed.";
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          message = isSingle
            ? "Only 1 file allowed."
            : "Too many files uploaded.";
        }
        return res.status(400).json({ success: false, error: message });
      } else if (err) {
        return res.status(400).json({ success: false, error: err.message });
      }
      next();
    });
  };

module.exports = {
  // ✅ Reusable for other modules
  singleUpload: handleMulterError(upload.single("image"), true),
  logoUpload: handleMulterError(upload.single("logo"), true),
  blogUpload: handleMulterError(upload.single("blog"), true),
  profilePicUpload: handleMulterError(upload.single("user"), true),
  ecrUpload: handleMulterError(upload.single("ecr"), true),
  pictureUpload: handleMulterError(upload.single("picture"), true),

  // ✅ For products (multiple images allowed)
  productUpload: handleMulterError(
    upload.fields([{ name: "product", maxCount: 5 }]),
    false
  ),

  // ✅ For orders (design, chart, techpack → separate folders)
  orderUpload: handleMulterError(upload.any(), false),
  videoUpload: handleMulterError(videoUpload.any(), false),
};
