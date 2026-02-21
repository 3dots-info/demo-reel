// React Imports
import React, { useState, useEffect, useRef } from "react"

// Third Party Imports
import { useLocation, useNavigate, useParams } from "react-router-dom"

// Shopify Imports
import {
	AffiliateIcon,
	ArrowLeftIcon,
	BlankIcon,
	DeleteIcon,
	LinkIcon,
	PlayCircleIcon,
	ProductIcon,
	SoundIcon,
} from "@shopify/polaris-icons"
import { Icon, Text, Button, Card, TextField, Select, Page, Grid } from "@shopify/polaris"

// Custom Component
import { handleErrorResponse } from "../../services/ApiMesaageHandling"
import { useShop } from "../../services/ShopContext"
import useApi from "../../CustComponent/Api"

// Icon
import ReelImg from "../../assets/accordionSvg/ReelImg.svg"
import AttachedReelPopup from "../Widgets/PlayList/AttachedReelPopup"
import AttachedProductPop from "../Widgets/ReelPops/AttachedProductPop"
import placeholderimage from "../../assets/placeholderimage.png"

const Quiz = () => {
	
	  useEffect(() => {
		// Initialize Tawk.to
		window.Tawk_API = window.Tawk_API || {};
		window.Tawk_LoadStart = new Date();
	
		const s1 = document.createElement("script");
		s1.async = true;
		s1.src = "https://embed.tawk.to/6830083f9804ee190879f2a0/1irtq0e69";
		s1.charset = "UTF-8";
		s1.setAttribute("crossorigin", "*");
		document.body.appendChild(s1);
	
		return () => {
		  s1.remove();
		};
	  }, []);

	// Hooks
	const { id } = useParams()
	const navigate = useNavigate()
	const shopName = useShop()
	const { Apicall } = useApi()
	const location = useLocation()
	const { newAction } = location.state || {}

	// State
	const [reels, setReels] = useState([])
	const [reelPagination, setReelPagination] = useState({})
	const [isAttachedReelPopupOpen, setIsAttachedReelPopupOpen] =
		useState(false)
	const [targetAnswerId, setTargetAnswerId] = useState(null)
	const [customData, setCustomData] = useState()
	const [initialSelectedIds, setInitialSelectedIds] = useState([])
	const [initialSelectedReels, setInitialSelectedReels] = useState([])
	const [product, setProduct] = useState([])
	const [pageProduct, setPageProduct] = useState(1)
	const [productPagination, setProductPagination] = useState({});
	const [isAttachedProductPopupOpen, setIsAttachedProductPopupOpen] =
		useState(false)
	const [targetProductId, setTargetProductId] = useState(null)
	const [initialSelectedProIds, setInitialSelectedProIds] = useState([])
	const [title, setTitle] = useState("")
	const [description, setDescription] = useState("")
    const [searchQuery, setSearchQuery] = useState("");
	const timeoutRef = useRef(null);
	
	const [formData, setFormData] = useState({
		answers: [
			{ id: "", value: "", action: "", url: "", selectedId: [] },
			{ id: "", value: "", action: "", url: "", selectedId: [] }],
	});

	useEffect(() => {
		if (customData?.quizOption) {
			setFormData(prev => {
				const existingAnswers = prev.answers || [];
				const baseAnswers = {
					"1234": ["1", "2", "3", "4"],
					"abcd": ["A", "B", "C", "D"],
					"roman": ["I", "II", "III", "IV"],
					"none": ["N1", "N2", "N3", "N4"],
				};

				const newIds = baseAnswers[customData.quizOption] || ["A", "B"];
				const mergedAnswers = existingAnswers.map((defaultAnswer, index) => ({
					id: newIds[index],
					value: existingAnswers[index]?.value || defaultAnswer.value,
					action: existingAnswers[index]?.action || defaultAnswer.action,
					url: existingAnswers[index]?.url || defaultAnswer.url,
					selectedId: existingAnswers[index]?.selectedId || defaultAnswer.selectedId,
				}));

				return { ...prev, answers: mergedAnswers };
			});
		}
	}, [customData?.quizOption]);

	const getQuiz = async () => {
		try {
			const { data, status, error } = await Apicall(
				`quize/quiz/${id}?shop=${shopName}&path=reelDetails`,
				"GET"
			)
			setCustomData(data?.quizeConfig)
			if (status) {
				setTitle(data.data.title)
				setDescription(data.data.description)
				generateAnswers(data?.quizeConfig?.quizOption, data.data.answers);
				setFormData(prevFormData => ({
					...prevFormData,
					answers: data.data.answers,
				}));
			} else {
				// handleErrorResponse(error);
			}
		} catch (err) {
			console.error("Unexpected error fetching quiz:", err)
		}
	}

	useEffect(() => {
		getQuiz()
	}, [id])

	const generateAnswers = (type) => {
		const baseAnswers = {
			"1234": ["1", "2"],
			"abcd": ["A", "B"],
			"roman": ["I", "II"],
			"none": ["N1", "N2"],
		};

		const labels = baseAnswers[type] || ["A", "B"];

		return labels.map(label => ({
			id: label,
			value: "",
			action: "",
			selectedId: [],
		}));
	};

	useEffect(() => {
		if (!isAttachedReelPopupOpen) {
			setTargetAnswerId(null)
			setInitialSelectedIds([])
			setInitialSelectedReels([])
		}
	}, [isAttachedReelPopupOpen])

	useEffect(() => {
		if (!isAttachedProductPopupOpen) {
			setTargetProductId(null)
			setInitialSelectedProIds([])
		}
	}, [isAttachedProductPopupOpen])

	const getReels = async (page = 1, search = "", interaction = "") => {
		const { data, status, error } = await Apicall(
			`reels-library/attach-reels-list/?shop=${shopName}&page=${page}&search=${search}&sortBy=${interaction}`,
			"GET"
		)
		if (status) {
			setReels(data?.data || [])
			setReelPagination(data?.pagination)
		} else {
			handleErrorResponse(error)
			setReels([])
		}
	}

	const getProduct = async () => {
		const { data, status, error } = await Apicall(
			`product-page-reels/get-reels?shop=${shopName}&page=${pageProduct}&search=${searchQuery}`,
			"GET"
		)
		if (status) {
			setProduct(data?.data || [])
			setProductPagination(data?.pagination || [])
		} else {
			handleErrorResponse(error)
			setProduct([])
		}
	}

	useEffect(() => {
		getProduct()
	}, [pageProduct])

	useEffect(() => {
		if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = setTimeout(() => {
            getProduct()
        }, 1000);
	}, [searchQuery])

	const options = [
		{
			label: "Show a Video",
			value: "video",
			prefix: <Icon source={PlayCircleIcon} />,
		},
		{
			label: "Redirect to a Link",
			value: "url",
			prefix: <Icon source={LinkIcon} />,
		},
		{
			label: "Display Product (PDP)",
			value: "product",
			prefix: <Icon source={ProductIcon} />,
		},
	]

	const handleAnswerChange = (value, field, id) => {
		setFormData(prevState => ({
			answers: prevState.answers.map(answer =>
				answer.id === id
					? {
						...answer,
						[field]: value,
						...(field === "action" ? { selectedId: [] } : {}),
					}
					: answer
			),
		}))
	}

	const getNextId = (answers, quizOption) => {
		if (quizOption === "1234") {
			return (parseInt(answers[answers.length - 1].id, 10) + 1).toString();
		} else if (quizOption === "abcd") {
			return String.fromCharCode(answers[answers.length - 1].id.charCodeAt(0) + 1);
		} else if (quizOption === "roman") {
			const romanNumbers = ["I", "II", "III", "IV"];
			const lastIndex = romanNumbers.indexOf(answers[answers.length - 1].id);
			return lastIndex + 1 < romanNumbers.length ? romanNumbers[lastIndex + 1] : "X";
		} else if (quizOption === "none") {
			return `N${answers.length + 1}`;
		}
		return "A";
	};

	const addAnswer = () => {
		setFormData((prevState) => {
			const nextId = getNextId(prevState.answers, customData.quizOption);
			return {
				answers: [
					...prevState.answers,
					{ id: nextId, value: "", action: "", selectedId: [] },
				],
			};
		});
	};

	const getNextIdAfterDelete = (index, quizOption) => {
		if (quizOption === "1234") {
			return (index + 1).toString();
		} else if (quizOption === "abcd") {
			return String.fromCharCode(65 + index);
		} else if (quizOption === "roman") {
			const romanNumbers = ["I", "II", "III", "IV"];
			return romanNumbers[index];
		} else if (quizOption === "none") {
			return `N${index + 1}`;
		}
		return "A";
	};

	const deleteAnswer = (id) => {
		setFormData((prevState) => {
			const updatedAnswers = prevState.answers
				.filter((answer) => answer.id !== id);

			const reorderedAnswers = updatedAnswers.map((answer, index) => ({
				...answer,
				id: getNextIdAfterDelete(index, customData.quizOption),
			}));

			return { ...prevState, answers: reorderedAnswers };
		});
	};

	// Submit Data
	const handleSaveData = async () => {
		try {
			const preparedAnswers = formData.answers.map(answer => {
				if (answer.action === "url") {
					const { selectedId, ...rest } = answer
					return rest
				} else if (answer.action === "product") {
					const { url, ...rest } = answer
					return rest
				} else if (answer.action === "video") {
					const { url, ...rest } = answer
					return rest
				} else {
				}
				return answer
			})

			const { status, error } = await Apicall(
				`quize/quizzes/${id}`,
				"POST",
				{
					interaction: "quiz",
					title,
					description,
					answers: preparedAnswers,
				}
			)

			if (status) {
				if (newAction) {
					navigate("/reels_library")
				} else {
					navigate(-1)
				}
			} else {
				handleErrorResponse(error)
			}
		} catch (err) {
			console.error("Unexpected error:", err)
		}
	}

	// Reels Selections
	const showAddReelPopup = answerId => {
		setTargetAnswerId(answerId)
		const targetAnswer = formData.answers.find(
			answer => answer.id === answerId
		)
		const initialReels = targetAnswer?.selectedId || [];
		const initialIds = (targetAnswer?.selectedId || [])?.map((item) => item?._id);
		setInitialSelectedIds(initialIds)
		setInitialSelectedReels(initialReels)
		setIsAttachedReelPopupOpen(true)
	}

	const removeReel = (answerId, reelId) => {
		setFormData(prevFormData => ({
			...prevFormData,
			answers: prevFormData.answers.map(answer =>
				answer.id === answerId
					? {
						...answer,
						selectedId: (answer.selectedId || []).filter(
							reel => reel._id !== reelId
						), // Remove ID
					}
					: answer
			),
		}))
	}
	const handleSelectedReels = selectedId => {
		setFormData(prevFormData => ({
			...prevFormData,
			answers: prevFormData.answers.map(answer =>
				answer.id === targetAnswerId
					? {
						...answer,
						selectedId: [
							...(answer.selectedId || []).filter(reel =>
								selectedId.some(
									selReel => selReel._id === reel?._id
								)
							),
							...selectedId
								.filter(
									selReel =>
										!answer.selectedId?.some(prevReel => prevReel._id === selReel._id)
								)
						],
					}
					: answer
			),
		}))
	}

	// Product Selections
	const showAddProductPopup = answerId => {
		setTargetProductId(answerId)
		const targetAnswer = formData.answers.find(
			answer => answer.id === answerId
		)
		const initialIds = targetAnswer?.selectedId || []
		setInitialSelectedProIds(initialIds)
		setIsAttachedProductPopupOpen(true)
	}
	const removeProductReel = (answerId, productId) => {
		setFormData(prevFormData => ({
			...prevFormData,
			answers: prevFormData.answers.map(answer =>
				answer.id === answerId
					? {
						...answer,
						selectedId: (answer.selectedId || []).filter(
							id => id !== productId
						),
					}
					: answer
			),
		}))
	}
	const handleSelectedProduct = selectedProducts => {
		setFormData(prevFormData => ({
			...prevFormData,
			answers: prevFormData.answers.map(answer =>
				answer.id === targetProductId
					? {
						...answer,
						selectedId: [
							...(answer.selectedId || [])?.filter(productId =>
								selectedProducts.some(
									selProduct =>
										selProduct.id === productId
								)
							),
							...selectedProducts?.filter(
									selProduct =>
										!(answer.selectedId || []).includes(
											selProduct.id
										)
								)
								.map(selProduct => selProduct.id),
						],
					}
					: answer
			),
		}))
	}

	return (
		<>
			<Page title="Create a Quiz for Your Video" backAction={{onAction : () => navigate(-1)}}>
				<Card padding={0}>
					<Grid>
						<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
							<div
								style={{
									width: "100%",
									// maxWidth: "35%",
									padding: "16px",
									backgroundColor: "#F3F3F3",
									display: "flex",
									flexDirection: "column",
									gap: "1rem",
									overflow: "auto",
									scrollbarWidth: "thin",
								}}
							>
								<Text variant="headingMd" fontWeight="semibold" as="span">
									Question
								</Text>
								<TextField
									label="Title"
									type="text"
									autoComplete="title"
									placeholder="Question line 1"
									value={title}
									onChange={value => setTitle(value)}
								/>
								<TextField
									label="Description"
									type="text"
									autoComplete="description"
									placeholder="Question line 2"
									value={description}
									onChange={value => setDescription(value)}
								/>
								<div>
									{formData.answers.map((answer, index) => (
										<div
											key={index}
											style={{
												marginTop:
													index === 0 ? "0px" : "20px",
											}}
										>
											<div
												style={{
													display: "flex",
													alignItems: "center",
													gap: "0.5rem",
													marginBottom: "10px",
												}}
											>
												{customData?.quizOption !== "none" && (
													<div
														style={{
															backgroundColor:
																index === 0
																	? "rgba(202, 230, 255, 1)"
																	: index === 1
																		? "rgba(242, 228, 161, 1)"
																		: index === 2
																			? "rgba(223, 217, 255, 1)"
																			: index === 3
																				? "rgba(255, 228, 198, 1)"
																				: "#95A5A6",
															color: "black",
															width: "32px",
															height: "32px",
															borderRadius: "8px",
															fontWeight: "600",
															display: "flex",
															alignItems: "center",
															justifyContent: "center",
															fontSize: "16px",
														}}
													>
														<p>{answer.id}</p>
													</div>
												)}
												<div style={{ width: "100%" }}>
													<TextField
														type="text"
														placeholder={`Answer ${answer.id}`}
														value={answer.value}
														clearButton
														onClearButtonClick={() =>
															handleAnswerChange(
																"",
																"value",
																answer.id
															)
														}
														onChange={value =>
															handleAnswerChange(
																value,
																"value",
																answer.id
															)
														}
													/>
												</div>
											</div>
											<div style={{ marginBottom: "10px" }}>
												<Select
													label="Action"
													placeholder="Chose a Action"
													options={options}
													value={answer.action}
													onChange={value =>
														handleAnswerChange(
															value,
															"action",
															answer.id
														)
													}
												/>
											</div>

											{answer.action === "video" ? (
												<>
													<div
														style={{
															display: "flex",
															flexDirection: "column",
															gap: "0.5rem",
														}}
													>
														{answer.selectedId?.map(
															reel => {
																return (
																		<div key={reel._id}>
																			<div style={{
																				display: "flex", justifyContent: "space-between", alignItems: "center",
																			}}>
																				<div style={{
																					display: "flex", alignItems: "center", gap: "0.5rem",
																				}}>
																					<div style={{
																						width: "50px",
																						height: "50px",
																					}}>
																						<video
																							style={{
																								width: "100%",
																								height: "100%",
																								borderRadius: "6px",
																							}}
																						>
																							{reel.reelUploadLink ? (
																								<source src={reel.reelUploadLink} alt={reel.reelTitle} type="video/mp4" />
																							) : (
																								<source src={reel.trimmedVideoUploadLink} alt={reel.reelTitle} type="video/mp4" />
																							)}
																						</video>
																					</div>
																					<Text>{reel.reelTitle}</Text>
																				</div>
																				<div
																					style={{
																						width: "30px", height: "30px", cursor: "pointer", backgroundColor: "white", borderRadius: "5px", display: "flex", alignItems: "center", justifyContent: "center",
																					}}
																					onClick={() =>
																						removeReel(
																							answer.id,
																							reel._id
																						)
																					}
																				>
																					<Icon source={DeleteIcon} tone="base" />
																				</div>
																			</div>
																		</div>
																)
															}
														)}
													</div>
													<div
														style={{ margin: "10px 0px", display: "flex", alignItems: "center", gap: "0.5rem" }}
													>
														<Button
															onClick={() =>
																showAddReelPopup(
																	answer.id
																)
															}
														>
															Choose Video
														</Button>
														<Button
															icon={DeleteIcon}
															onClick={() =>
																deleteAnswer(
																	answer.id
																)
															}
															disabled={
																formData.answers
																	.length <= 2
															}
														>
															Delete Answer
														</Button>
													</div>
												</>
											) : answer.action === "url" ? (
												<div
													style={{
														margin: "10px 0px",
														display: "flex",
														alignItems: "center",
														gap: "0.5rem",
													}}
												>
													<TextField
														type="link"
														label="Page Url"
														placeholder="www.shopify.com"
														value={answer.url || ""}
														onChange={value =>
															handleAnswerChange(
																value,
																"url",
																answer.id
															)
														}
													/>
													<div
														style={{
															marginTop: "25px",
														}}
													>
														<Button
															icon={DeleteIcon}
															onClick={() =>
																deleteAnswer(
																	answer.id
																)
															}
															disabled={
																formData.answers
																	.length <= 2
															}
														>
															Delete Answer
														</Button>
													</div>
												</div>
											) : answer.action === "product" ? (
												<>
													<div
														style={{
															display: "flex",
															flexDirection: "column",
															gap: "0.5rem",
														}}
													>
														{answer.selectedId?.map(
															productId => {
																const pro =
																	product.find(
																		prod =>
																			prod.id ===
																			productId
																	)
																if (!pro)
																	return null

																return (
																	product && (
																		<div
																			key={
																				pro.id
																			}
																		>
																			<div
																				style={{
																					display: "flex", justifyContent: "space-between", alignItems: "center",
																				}}
																			>
																				<div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
																					<div style={{ width: "50px", height: "50px" }}>
																						<img src={pro.imageUrl || placeholderimage} width="100%" />
																					</div>
																					<Text>{pro.title || placeholderimage}</Text>
																				</div>
																				<div
																					style={{
																						width: "30px", height: "30px", cursor: "pointer", backgroundColor: "white", borderRadius: "5px", display: "flex", alignItems: "center", justifyContent: "center",
																					}}
																					onClick={() =>
																						removeProductReel(
																							answer.id,
																							pro.id
																						)
																					}
																				>
																					<Icon source={DeleteIcon} tone="base" />
																				</div>
																			</div>
																		</div>
																	)
																)
															}
														)}
													</div>
													<div
														style={{
															margin: "10px 0px",
															display: "flex",
															alignItems: "center",
															gap: "0.5rem",
														}}
													>
														<Button onClick={() => showAddProductPopup(answer.id)}>
															Choose Product
														</Button>
														<Button icon={DeleteIcon} onClick={() => deleteAnswer(answer.id)} disabled={formData.answers.length <= 2}>
															Delete Answer
														</Button>
													</div>
												</>
											) : answer.action === "none" ? (
												<div style={{ margin: "10px 0px", display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
													<Button
														icon={DeleteIcon}
														onClick={() => deleteAnswer(answer.id)}
														disabled={formData.answers.length <= 2}
													>
														Delete Answer
													</Button>
												</div>
											) : null}
										</div>
									))}
									{formData.answers.length < 4 && (
										<div style={{ marginTop: "10px" }}>
											<Button
												variant="primary"
												onClick={addAnswer}
											>
												Add Answer
											</Button>
										</div>
									)}
								</div>
							</div>
						</Grid.Cell>
						<Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
							<div
								style={{
									width: "100%",
									padding: "16px",
									height: "calc(100vh - 200px)",
									display: "flex",
									justifyContent: "center",
									alignItems: "center",
								}}
							>
								<div style={{ position: "relative", width: "280px" }}>
									<img src={ReelImg} width="100%" />
									<div style={{ position: "absolute", top: 10, right: 0, }}>
										<div
											style={{
												backgroundColor: "#F3F3F3",
												width: "30px",
												height: "30px",
												display: "flex",
												justifyContent: "center",
												alignItems: "center",
												borderRadius: "10px 0px 0px 10px",
											}}
										>
											<Icon source={SoundIcon} />
										</div>
										<div
											style={{
												backgroundColor: "#F3F3F3",
												width: "30px",
												height: "30px",
												display: "flex",
												justifyContent: "center",
												alignItems: "center",
												borderRadius: "10px 0px 0px 10px",
												marginTop: "10px",
											}}
										>
											<Icon source={AffiliateIcon} />
										</div>
									</div>
									<div
										style={{
											position: "absolute",
											bottom: 20,
											left: 10,
											backgroundColor:
												"rgba(255, 255, 255, 0.7)",
											borderRadius: "10px",
											padding: "10px 20px",
											width: "260px",
										}}
									>
										<div style={{ display: "flex", flexDirection: "column", marginBottom: "10px", lineHeight: "25px" }}>
											<p style={{ fontSize: "16px", fontWeight: "500" }}>
												{title}
											</p>
											<span style={{ lineHeight: "14px" }}>
												{description}
											</span>
										</div>
										<div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
											{formData.answers.map((v, i) => (
												<div
													key={i}
													style={{
														backgroundColor: "white",
														borderRadius: "8px",
														width: "100%",
														display: "flex",
														alignItems: "center",
														gap: "0.5rem",
														padding: "5px 10px",
														cursor: "pointer"
													}}
												>
													{customData?.quizOption !== "none" && (
														<p style={{ fontSize: "14px", fontWeight: "500" }}>
															{v.id}.
														</p>
													)}
													<p style={{ fontSize: "14px", fontWeight: "500" }}>
														{v.value || "Enter Answer"}
													</p>
												</div>
											))}
										</div>
									</div>
								</div>
							</div>
						</Grid.Cell>
					</Grid>
					<div
						style={{
							display: "flex",
							justifyContent: "end",
							padding: "16px",
							borderTop: "1px solid #e3e3e3",
						}}
					>
						<Button variant="primary" onClick={handleSaveData}>
							Save
						</Button>
					</div>
				</Card>
			</Page>

			{/* Reels Pops */}
			<AttachedReelPopup
				reels={reels}
				isAttachedReelPopupOpen={isAttachedReelPopupOpen}
				setIsAttachedReelPopupOpen={setIsAttachedReelPopupOpen}
				onSelectionChange={handleSelectedReels}
				initialSelectedIds={initialSelectedIds}
				initialSelectedReels={initialSelectedReels}
				reelPagination={reelPagination}
				getReels={getReels}
				singleSelect={true}
			/>

			{/* Products Pops */}
			<AttachedProductPop
				reels={product}
				productPagination={productPagination}
				setPageProduct={setPageProduct}
				isAttachedProductPopupOpen={isAttachedProductPopupOpen}
				setIsAttachedProductPopupOpen={setIsAttachedProductPopupOpen}
				onSelectionChange={handleSelectedProduct}
				initialSelectedIds={initialSelectedProIds}
				searchQuery={searchQuery}
				setSearchQuery={setSearchQuery}
				singleSelect={true}
			/>
		</>
	)
}

export default Quiz
