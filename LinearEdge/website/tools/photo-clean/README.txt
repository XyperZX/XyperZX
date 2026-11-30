Καθαρισμός φωτογραφιών προϊόντων (τρέχει τοπικά, δεν ανεβαίνει στο site)

1. process.py  : αφαιρεί τα λογότυπα (LaMa inpainting μέσα στα κουτιά του boxes.txt),
                 το αχνό μοτίβο στις σκούρες επιφάνειες (tint.py), το φόντο (rembg isnet)
                 και κάνει τα σχέδια τομής διάφανα.
2. integrate.py: βάζει τα καθαρά αρχεία στο static/assets/img/photos με σειρά
                 cut-out -> σχέδιο -> φωτογραφία χώρου και γράφει το tools/data/photo-kinds.json.

Χρειάζονται: pip install rembg onnxruntime opencv-python-headless, και το μοντέλο LaMa ONNX
(opencv_zoo: inpainting_lama_2025jan.onnx) στο models/lama.onnx του φακέλου εργασίας.
boxes.txt: <όνομα> x0 y0 x1 y1 (κλάσματα 0-1 της εικόνας) για κάθε λογότυπο.
drop.txt : εικόνες που δεν μπαίνουν στο site (χρωματολόγια, τουρκικά φύλλα).
