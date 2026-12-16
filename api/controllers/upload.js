export function uploadImage(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "Please select an image file to upload." });
  }

  return res.status(200).json({
    filename: req.file.filename,
    url: `/uploads/${req.file.filename}`,
  });
}
