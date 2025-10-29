import { useState, useEffect } from "react";
import "./App.css";

function App() {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [imageUrl, setImageUrl] = useState("");
    const [error, setError] = useState("");
    const [history, setHistory] = useState([]);

    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

    // 로컬스토리지에서 히스토리 로드
    const loadHistory = () => {
        const saved = localStorage.getItem("imageUploadHistory");
        if (saved) {
            const parsedHistory = JSON.parse(saved);
            // 3일 이내의 데이터만 필터링
            const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
            const filteredHistory = parsedHistory.filter((item) => item.timestamp > threeDaysAgo);

            // 필터링된 데이터로 로컬스토리지 업데이트
            localStorage.setItem("imageUploadHistory", JSON.stringify(filteredHistory));
            setHistory(filteredHistory);
        }
    };

    // 히스토리에 새 항목 추가
    const addToHistory = (url, filename, fileSize, preview) => {
        const newItem = {
            id: Date.now(),
            url,
            filename,
            fileSize,
            preview, // base64 이미지 데이터
            timestamp: Date.now(),
            uploadDate: new Date().toLocaleString("ko-KR"),
        };

        const saved = localStorage.getItem("imageUploadHistory");
        const currentHistory = saved ? JSON.parse(saved) : [];
        const updatedHistory = [newItem, ...currentHistory];

        localStorage.setItem("imageUploadHistory", JSON.stringify(updatedHistory));
        setHistory(updatedHistory);
    };

    // 히스토리에서 항목 삭제
    const removeFromHistory = (id) => {
        const updatedHistory = history.filter((item) => item.id !== id);
        localStorage.setItem("imageUploadHistory", JSON.stringify(updatedHistory));
        setHistory(updatedHistory);
    };

    // 컴포넌트 마운트 시 히스토리 로드
    useEffect(() => {
        loadHistory();
    }, []);

    const uploadImage = async (fileToUpload) => {
        if (!fileToUpload) return;

        setUploading(true);
        setError("");

        try {
            const formData = new FormData();
            formData.append("image", fileToUpload);

            // API_BASE_URL이 이미 전체 경로를 포함하는지 확인
            const apiUrl = API_BASE_URL.endsWith("/image/uploadfile") ? API_BASE_URL : `${API_BASE_URL}/image/uploadfile`;

            const response = await fetch(apiUrl, {
                method: "POST",
                body: formData,
            });

            if (!response.ok) throw new Error("업로드에 실패했습니다.");

            const data = await response.json();

            // API 응답에서 파일 경로 추출
            if (data.info && data.info.filename) {
                // 베이스 URL에서 API 경로 제거하고 파일 경로 추가
                const baseUrl = API_BASE_URL.replace(/\/image\/uploadfile$/, "");
                const imageUrl = `${baseUrl}/${data.info.filename}`;

                // 파일 미리보기 생성
                const fileReader = new FileReader();
                fileReader.onload = (e) => {
                    // 히스토리에 추가 (미리보기 포함)
                    addToHistory(imageUrl, data.info.originalname, data.info.size, e.target.result);
                };
                fileReader.readAsDataURL(fileToUpload);

                // 현재 업로드 상태 초기화
                setFile(null);
                setImageUrl("");

                // 파일 입력 초기화
                const fileInput = document.getElementById("file-input");
                if (fileInput) fileInput.value = "";
            } else {
                throw new Error("이미지 URL을 받지 못했습니다.");
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setUploading(false);
        }
    };

    const handleFileSelect = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile?.type.startsWith("image/")) {
            setFile(selectedFile);
            setError("");
            setImageUrl("");
            // 파일 선택 시 자동으로 업로드
            uploadImage(selectedFile);
        } else {
            setError("이미지 파일만 업로드 가능합니다.");
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile?.type.startsWith("image/")) {
            setFile(droppedFile);
            setError("");
            setImageUrl("");
            // 드롭 시 자동으로 업로드
            uploadImage(droppedFile);
        }
    };

    const copyToClipboard = (url) => {
        navigator.clipboard.writeText(url);
        alert("클립보드에 복사됨!");
    };

    return (
        <div className="app">
            <div className="container">
                <h1>이미지 URL 생성기</h1>

                {/* 항상 표시되는 업로드 영역 */}
                <div className={`upload-area ${uploading ? "uploading" : ""}`} onDrop={handleDrop} onDragOver={(e) => e.preventDefault()} onClick={() => document.getElementById("file-input").click()}>
                    <div className="upload-content">
                        {uploading ? (
                            <>
                                <div className="upload-icon loading">⏳</div>
                                <p>이미지 업로드 중...</p>
                                <small>{file?.name}</small>
                            </>
                        ) : (
                            <>
                                <div className="upload-icon">📁</div>
                                <p>이미지를 드래그하거나 클릭해서 선택하세요</p>
                                <small>JPG, PNG, GIF 등 • 선택 시 자동 업로드</small>
                            </>
                        )}
                    </div>
                    <input id="file-input" type="file" accept="image/*" onChange={handleFileSelect} style={{ display: "none" }} disabled={uploading} />
                </div>

                {error && <div className="error">❌ {error}</div>}

                {/* 히스토리 섹션 */}
                <div className="history-section">
                    <h3>최근 업로드된 이미지 ({history.length}개)</h3>
                    {history.length === 0 ? (
                        <p className="no-history">아직 업로드된 이미지가 없습니다.</p>
                    ) : (
                        <div className="history-grid">
                            {history.map((item) => (
                                <div key={item.id} className="history-card">
                                    <div className="history-preview">
                                        <img src={item.url} alt={item.filename} />
                                    </div>
                                    <div className="history-info">
                                        <div className="history-filename">{item.filename}</div>
                                        <div className="history-meta">
                                            {item.uploadDate} • {(item.fileSize / 1024 / 1024).toFixed(2)} MB
                                        </div>
                                        <div className="history-url">{item.url}</div>
                                        <div className="history-actions">
                                            <button onClick={() => copyToClipboard(item.url)} className="history-copy-btn">
                                                복사
                                            </button>
                                            <button onClick={() => removeFromHistory(item.id)} className="history-delete-btn">
                                                삭제
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default App;
