import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import RichTextEditor from '../../components/RichTextEditor/RichTextEditor';
import getQuestionDetails from '../../api/getQuestionDetails.api'
import DifficultySelect from '../../components/DifficultySelect/DifficultySelect'
import VideoLinkInput from '../../components/VideoLink/VideoLinkInput'
import updateQuestion from '../../api/updateQuestion.api'
import addAnswerPic from '../../api/addAnswerPic.api'
import updateAutoCorrect from '../../api/updateAutoCorrect.api'
import getQuestionReports from '../../api/getQuestionReports.api'
import resolveQuestionReports from '../../api/resolveQuestionReports.api'
import correctIcon from '../../correct-icon.png'
import '../../reusable.css'
import './UpdateQuestion.css'

const UpdateQuestion = () => {
    const [serverOperationError, setserverOperationError] = useState(null)
    const [serverOperationLoading, setServerOperationLoading] = useState(false)
    const [autoCorrectLoading, setAutoCorrectLoading] = useState(false)
    const [questionDetails, setQuestionDetails] = useState({})
    const [loading, setLoading] = useState(true)
    const [serverLoadingPic, setServerLoadingPic] = useState(false)
    const [question, setQuestion] = useState('')
    const [answer, setAnswer] = useState('')
    const [explanation, setExplanation] = useState('')
    const [videoUrl, setVideoUrl] = useState('')
    const [allAnswer, setAllAnswer] = useState([])
    const [questionPic, setQuestionPic] = useState()
    const [answerPic, setAnswerPic] = useState()
    const [previewQuestionPic, setPreviewQuestionPic] = useState()
    const [previewAnswerPic, setPreviewAnswerPic] = useState()
    const [quesionAdded, setQuesionAdded] = useState(false)
    const [quesionFullAdded, setQuesionFullAdded] = useState(false)
    const [questionType, setQuestionType] = useState('')
    const [mcqAnswerFs, setMcqAnswerFs] = useState('')
    const [mcqAnswerSe, setMcqAnswerSe] = useState('')
    const [mcqAnswerTh, setMcqAnswerTh] = useState('')
    const [mcqAnswerFr, setMcqAnswerFr] = useState('')
    // Which option is the correct one (0-3). Its text is read when the question is saved, so editing the
    // option after choosing it keeps the two the same
    const [correctIndex, setCorrectIndex] = useState(0)
    const [questionReports, setQuestionReports] = useState([])
    const [difficulty, setDifficulty] = useState('')

    const { questionID, questionTypeID, unitID, questionTypeName, subjectID } = useParams()
    const navigate = useNavigate()

    useEffect(() => {
        getQuestion()
        if (questionID) {
            getQuestionReports(questionID, setQuestionReports)
        }
    }, [questionID])

    const getQuestion = async () => {
        // The question's points are not shown: every question is worth 1 mark
        await getQuestionDetails(questionID, setQuestionDetails, setLoading, setQuestion, setAllAnswer, () => {}, setQuestionType, setMcqAnswerFs, setMcqAnswerSe, setMcqAnswerTh, setMcqAnswerFr, setExplanation)
    }

    // The saved correct answer is selected when the question opens (the options are filled as getQuestionDetails
    // fills them: the first three, then the last). None is selected when it matches no option: the admin chooses one.
    useEffect(() => {
        if (!questionDetails || questionDetails.typeOfAnswer !== 'MCQ') return
        const options = questionDetails.wrongAnswer || []
        const shown = [options[0], options[1], options[2], options[options.length - 1]]
        const correct = String(questionDetails.correctAnswer || '').trim().toLowerCase()
        setCorrectIndex(shown.findIndex(o => o != null && String(o).trim().toLowerCase() === correct))
    }, [questionDetails])

    // The saved difficulty and video, when the question opens ('' when it has none)
    useEffect(() => {
        setDifficulty(questionDetails?.difficulty || '')
        setVideoUrl(questionDetails?.videoUrl || '')
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [questionDetails?._id])

    // Strips HTML tags to check if editor content is effectively empty
    const isQuestionEmpty = (html) => !html || html.replace(/<(.|\n)*?>/g, '').trim() === ''

    const selectQuestionPic = (e) => {
        setQuestionPic(e.target.files[0])
        const picUrl = URL.createObjectURL(e.target.files[0])
        setPreviewQuestionPic(picUrl)
    }

    const selectAnswerPic = (e) => {
        setAnswerPic(e.target.files[0])
        const picUrl = URL.createObjectURL(e.target.files[0])
        setPreviewAnswerPic(picUrl)
    }

    const addAnswer = () => {
        if (isQuestionEmpty(answer)) return;
        setAllAnswer(current => [...current, answer]);
        setAnswer(''); // ReactQuill is controlled – clears automatically
    }

    const removeAnswer = (item) => {
        setAllAnswer(current => current.filter(e => e !== item))
    }

    const handleUpadteQuestion = () => {
        if (isQuestionEmpty(question)
            || (allAnswer.length === 0 && questionType === 'Essay')
            || (isQuestionEmpty(mcqAnswerFr) && questionType === 'MCQ')
            || (isQuestionEmpty(mcqAnswerFs) && questionType === 'MCQ')
            || (isQuestionEmpty(mcqAnswerSe) && questionType === 'MCQ')
            || (isQuestionEmpty(mcqAnswerTh) && questionType === 'MCQ')) {
            setserverOperationError('Enter the question data first!')
        } else if (questionType === 'MCQ' && correctIndex < 0) {
            setserverOperationError('Choose the correct answer first!')
        } else {
            const data = new FormData()
            if (questionPic) {
                data.append('image', questionPic)
            }
            data.append('question', question)
            if (questionType == 'Essay') {
                allAnswer.map(item => {
                    const cleanAnswer = item.replace(/<[^>]*>?/gm, '').trim();
                    data.append('answer', cleanAnswer)
                })
            }
            if (questionType == 'MCQ') {
                data.append('correctAnswer', [mcqAnswerFs, mcqAnswerSe, mcqAnswerTh, mcqAnswerFr][correctIndex])
                data.append('wrongAnswer', mcqAnswerFs)
                data.append('wrongAnswer', mcqAnswerSe)
                data.append('wrongAnswer', mcqAnswerTh)
                data.append('wrongAnswer', mcqAnswerFr)
            }
            // Every question is worth 1 mark, as on the SAT (the server saves 1 whatever is sent)
            data.append('questionPoints', 1)
            data.append('explanation', explanation)
            // '' clears a difficulty saved before
            data.append('difficulty', difficulty)
            // '' takes off the video saved before
            data.append('videoUrl', videoUrl.trim())
            updateQuestion(data, questionID, setserverOperationError, setServerOperationLoading, (val) => {
                setQuesionAdded(val)
                if (val) {
                    resolveQuestionReports(questionID, 'Resolved by admin during question revision', () => {
                        setQuestionReports([])
                    })
                }
            })
        }
    }

    const uploadAnswerPic = () => {
        if (answerPic) {
            const data = new FormData()
            data.append('image', answerPic)
            addAnswerPic(data, questionDetails._id, setserverOperationError, setServerLoadingPic, setQuesionFullAdded, 'update', navigate, questionDetails.chapter, questionTypeID, unitID, questionTypeName, subjectID)
        } else {
            setserverOperationError('Upload the answer picture first!')
        }
    }

    const handleUpadteAutoCorrect = () => {
        updateAutoCorrect(questionID, setserverOperationError, setAutoCorrectLoading, setQuestionDetails)
    }

    if (loading) return (<div className='loading-container'><div className='d-flex justify-content-center'><span className="page-loader"></span></div></div>)

    return (
        <div className="update-question">
            <div>
                <p className='text-color head-title'>Update the question</p>
                {questionReports.length > 0 && (
                    <div style={{
                        background: '#fff1f2',
                        border: '1.5px solid #fecdd3',
                        borderLeft: '5px solid #e11d48',
                        borderRadius: '8px',
                        padding: '14px 18px',
                        margin: '16px 0 20px 0'
                    }}>
                        <div className="d-flex justify-content-space-between align-items-center" style={{ marginBottom: '8px' }}>
                            <strong style={{ color: '#be123c', fontSize: '14px' }}>
                                <i className="fa fa-flag" aria-hidden="true" style={{ marginRight: '8px' }}></i>
                                Student Problem Reports ({questionReports.length})
                            </strong>
                            <button
                                type="button"
                                className="button"
                                style={{ padding: '4px 12px', fontSize: '12px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                                onClick={() => {
                                    resolveQuestionReports(questionID, 'Resolved by admin during question revision', () => {
                                        setQuestionReports([]);
                                    });
                                }}
                            >
                                ✓ Mark Reports as Resolved
                            </button>
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#881337', lineHeight: '1.6' }}>
                            {questionReports.map(r => (
                                <li key={r._id}>
                                    <strong>{r.reason}:</strong> {r.comment ? `"${r.comment}"` : <em>(no comment)</em>} &bull; <small>by {r.reporterName || 'Student'} ({new Date(r.createdAt).toLocaleDateString()})</small>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                {(serverOperationError) ? <p className='text-error'>{serverOperationError}</p> : ''}
                {(previewQuestionPic) ? <img className='preview-img' src={previewQuestionPic} alt="" /> : (questionDetails.questionPic) ? <div className='question-pic'>
                    <img src={questionDetails.questionPic} alt="" />
                    <label>
                        <i className="fa fa-pencil" aria-hidden="true"></i>
                        <input className='select-input' type="file" name='images' onChange={selectQuestionPic} accept='.png, .jpg, .jpeg, .webp' />
                    </label>
                </div> : <label>
                    <div>
                        <i className="fa fa-camera" aria-hidden="true"></i>
                        <p>Choose the question picture</p>
                    </div>
                    <input className='select-input' type="file" name='images' onChange={selectQuestionPic} accept='.png, .jpg, .jpeg, .webp' />
                </label>}
                <div className="auto-correct-update d-flex align-items-center">
                    <p>This question is {questionDetails.autoCorrect ? 'Auto Correct' : 'Not Auto Correct'}</p>
                    {autoCorrectLoading ? <p>Waiting...</p> : <p onClick={handleUpadteAutoCorrect}>(Chanage it to {questionDetails.autoCorrect ? 'Not Auto Correct' : 'Auto Correct'})</p>}
                </div>
                <DifficultySelect value={difficulty} onChange={setDifficulty} />
                <div className="question-editor-wrapper">
                    <RichTextEditor
                        value={question}
                        onChange={setQuestion}
                        placeholder="Type your question here. Click Σ to insert a math formula visually."
                    />
                </div>
                {(questionType == 'Essay') ? <div className="keyboard essay-answer">
                    <div className="essay-math-input">
                        <RichTextEditor
                            value={answer}
                            onChange={setAnswer}
                            placeholder="Type the answer. Click Σ to insert a math formula visually."
                        />
                    </div>
                    <li onClick={addAnswer}>+</li>
                </div> : (questionType == 'MCQ') ? <div className="keyboard mcq-answer d-flex">
                        <div className='mcq-input'>
                            <div className='d-flex align-items-center answer-toggel'>
                                <input type="radio" id="correct_1" checked={correctIndex === 0} name="correct-answer" onChange={() => setCorrectIndex(0)} />
                                <p>Answer 1 (Correct answer)</p>
                            </div>
                            <RichTextEditor
                                value={mcqAnswerFs}
                                onChange={setMcqAnswerFs}
                                placeholder="Type answer 1"
                            />
                        </div>
                        <div className='mcq-input'>
                            <div className='d-flex align-items-center answer-toggel'>
                                <input type="radio" id="correct_2" checked={correctIndex === 1} name="correct-answer" onChange={() => setCorrectIndex(1)} />
                                <p>Answer 2 (Correct answer)</p>
                            </div>
                            <RichTextEditor
                                value={mcqAnswerSe}
                                onChange={setMcqAnswerSe}
                                placeholder="Type answer 2"
                            />
                        </div>
                        <div className='mcq-input'>
                            <div className='d-flex align-items-center answer-toggel'>
                                <input type="radio" id="correct_3" checked={correctIndex === 2} name="correct-answer" onChange={() => setCorrectIndex(2)} />
                                <p>Answer 3 (Correct answer)</p>
                            </div>
                            <RichTextEditor
                                value={mcqAnswerTh}
                                onChange={setMcqAnswerTh}
                                placeholder="Type answer 3"
                            />
                        </div>
                        <div className='mcq-input'>
                            <div className='d-flex align-items-center answer-toggel'>
                                <input type="radio" id="correct_4" checked={correctIndex === 3} name="correct-answer" onChange={() => setCorrectIndex(3)} />
                                <p>Answer 4 (Correct answer)</p>
                            </div>
                            <RichTextEditor
                                value={mcqAnswerFr}
                                onChange={setMcqAnswerFr}
                                placeholder="Type answer 4"
                            />
                        </div>
                    </div> : ''}
                <div className='d-flex flex-wrap'>
                    {(allAnswer.length != 0) ? allAnswer.map((item, index) => {
                        return (
                            <div className='answer-item' key={index}>
                                <p dangerouslySetInnerHTML={{ __html: item }} />
                                <span onClick={() => removeAnswer(item)}>x</span>
                            </div>
                        )
                    }) : ''}
                </div>
                <div className="explanation-editor-wrapper" style={{ marginTop: '20px', marginBottom: '20px' }}>
                    <p style={{ fontWeight: 600, color: '#334155', marginBottom: '8px', fontSize: '15px' }}>
                        💡 Question Explanation (shown to students when solved)
                    </p>
                    <RichTextEditor
                        value={explanation}
                        onChange={setExplanation}
                        placeholder="Type question explanation and model solution here. Click Σ to insert a math formula visually."
                    />
                </div>
                <VideoLinkInput value={videoUrl} onChange={setVideoUrl} />
                <p style={{ color: '#64748b', fontSize: '14px', margin: '4px 0 12px' }}>Every question is worth 1 mark, as on the SAT.</p>
                {(questionType == 'Graph') ? <div className="d-flex">
                    <img className='graph-preview graph-preview-fs' src={questionDetails.correctPicAnswer} alt="" />
                    <img className='graph-preview' src={questionDetails.wrongPicAnswer[0]} alt="" />
                    <img className='graph-preview' src={questionDetails.wrongPicAnswer[1]} alt="" />
                    <img className='graph-preview' src={questionDetails.wrongPicAnswer[2]} alt="" />
                </div> : ""}
                <div className="d-flex">
                    <button className='button' onClick={handleUpadteQuestion}>{(serverOperationLoading) ? <span className="button-loader"></span> : 'Update'}</button>
                    {questionTypeName ? (
                        <Link to={`/chapter/${questionTypeName}/${questionDetails.chapter}/${questionTypeID}/${unitID}/${subjectID}`}><button className='button cancel-button'>Cancel</button></Link>
                    ) : (
                        <button className='button cancel-button' type="button" onClick={() => navigate(-1)}>Cancel</button>
                    )}
                </div>
                {(quesionAdded) ? <div className='correct d-flex align-items-center'>
                    <img src={correctIcon} alt="" />
                    <p>Question updated success.</p>
                </div> : ''}
            </div>
        </div>
    );
}

export default UpdateQuestion;
