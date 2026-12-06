import os

from pypdf import PdfReader
import pypdf


def extract_text(pdf_path):
    reader = PdfReader(pdf_path)
    text = ""
    for page in reader.pages:
        text += page.extract_text() or ""
      
    if not text.strip():
     raise ValueError("No extractable text found in PDF")
    
    return text



if __name__ == "__main__":
    try:
         file_path= "Test_input/Final_Resume1.pdf"
         if os.path.exists(file_path):
           result = extract_text(file_path)
           print(result)
         else:
              raise FileNotFoundError("File not found")
    except pypdf.errors.PdfReadError as e:
            print("error:", e)
    except pypdf.errors.EmptyFileError as e:
            print("error: PDF file is empty")
    except Exception as e:
            print("error:", e)

    