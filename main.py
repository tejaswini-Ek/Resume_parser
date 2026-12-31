from resume_parser.llm_service import analyze_resume

if __name__ == "__main__":
    result = analyze_resume("Test_input/Final_Resume1.pdf")
    print(result,model.dump())