// React Imports
import React, { useState, useEffect } from "react"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Shopify Imports
import {
	Grid,
	Card,
	Text,
	Icon,
	Button,
	Checkbox,
	TextField,
	InlineError,
	Page,
	BlockStack,
	Divider,
	InlineStack,
	Box
} from "@shopify/polaris"
import { ViewIcon, XIcon, AlertCircleIcon } from "@shopify/polaris-icons"

// Images
import WelcomeImage from "../assets/Welcome.png"

// Custom Component
import { useToastHandler } from "../services/ApiMesaageHandling"
import { useShop } from "../services/ShopContext"
import { usePlan } from "../services/PlanContext"
import PhoneInput from "react-phone-input-2"
import "react-phone-input-2/lib/style.css"

const Welcome = () => {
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
	const navigate = useNavigate()
	const backendBaseUrl = process.env.REACT_APP_API_URL
	const shopName = useShop()
	const showToast = useToastHandler();
	const { getSelectedPlan } = usePlan()

	// State
	const [checked, setChecked] = useState(false)
	const [formData, setFormData] = useState({
		firstName: "",
		lastName: "",
		email: "",
		number: "",
		designation: "",
	})
	const { firstName, lastName, email, number, designation } = formData
	const [checkedError, setCheckedError] = useState(false)
	const [popupOpen, setPopupOpen] = useState(false)
	const [contactPopup, setContactPopup] = useState(false)
	const [contactFormData, setContactFormData] = useState({
		name: "",
		email: "",
		message: "",
	})
	const [errors, setErrors] = useState({});
	const [contactErrors, setContactErrors] = useState({});

	// Helper: Individual field validators (return true if valid, false if invalid)
	const isValidFirstName = (val) => val.trim().length >= 2 && /^[A-Za-z\s]+$/.test(val);
	const isValidLastName = (val) => val.trim().length >= 2 && /^[A-Za-z\s]+$/.test(val);
	const isValidEmail = (val) => /^\S+@\S+\.\S+$/.test(val.trim());
	const isValidPhone = (val) => val.replace(/\D/g, "").length >= 10;
	const isValidDesignation = (val) => val.trim().length >= 2 && /^[A-Za-z\s]+$/.test(val);
	const isValidContactEmail = (val) => /^\S+@\S+\.\S+$/.test(val.trim());

	const validateForm = () => {
		const newErrors = {};

		if (!firstName.trim()) newErrors.firstName = "First name is required";

		if (!lastName.trim()) newErrors.lastName = "Last name is required";

		if (!email.trim()) newErrors.email = "Email is required";
		else if (!/^\S+@\S+\.\S+$/.test(email)) newErrors.email = "Invalid email address";

		if (!number.trim()) newErrors.number = "Number is required";
		else if (number.replace(/\D/g, "").length < 10) newErrors.number = "Valid phone number is required";

		if (!designation.trim()) newErrors.designation = "Designation is required";

		if (!checked) setCheckedError(true);

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0 && checked;
	};

	const validateContactForm = () => {
		const newErrors = {};

		if (!contactFormData.name.trim()) newErrors.name = "Name is required";

		if (!contactFormData.email.trim()) newErrors.email = "Email is required";
		else if (!/^\S+@\S+\.\S+$/.test(email)) newErrors.email = "Invalid email address";

		if (!contactFormData.message.trim()) newErrors.message = "Message is required";

		setContactErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleFormChange = (value, name) => {
		if (
			name === "firstName" ||
			name === "lastName" ||
			name === "designation"
		) {
			const alphabetRegex = /^[A-Za-z\s]*$/
			if (!alphabetRegex.test(value)) {
				return
			}
		}
		setFormData({ ...formData, [name]: value })

		// First, assume it's invalid until proven otherwise
		let fieldError;

		switch (name) {
			case "firstName":
				if (!value.trim()) fieldError = "First name is required";
				else if (!isValidFirstName(value)) fieldError = "Invalid characters";
			break;
			case "lastName":
				if (!value.trim()) fieldError = "Last name is required";
				else if (!isValidLastName(value)) fieldError = "Invalid characters";
			break;
			case "email":
				if (!value.trim()) fieldError = "Email is required";
				else if (!isValidEmail(value)) fieldError = "Invalid email address";
			break;
			case "number":
				if (!value.trim()) fieldError = "Number is required";
				else if (!isValidPhone(value)) fieldError = "Valid phone number is required (min 10 digits)";
			break;
			case "designation":
				if (!value.trim()) fieldError = "Designation is required";
				else if (!isValidDesignation(value)) fieldError = "Invalid characters";
			break;
		}

		// Update errors: set if invalid, remove if valid (or empty)
		setErrors((prev) => {
			if (fieldError) {
				return { ...prev, [name]: fieldError };
			} else {
				const { [name]: _, ...rest } = prev;
				return rest;
			}
		});
	}

	const handleContactFormChange = (value, name) => {
        if (name === "name" || name === "message") {
            const alphabetRegex = /^[A-Za-z\s]*$/
            if (!alphabetRegex.test(value)) {
                return
            }
        }
        setContactFormData({ ...contactFormData, [name]: value })

		let fieldError;

		switch (name) {
			case "name":
				if (!value.trim()) fieldError = "Name is required";
			break;
			case "email":
				if (!value.trim()) fieldError = "Email is required";
				else if (!isValidContactEmail(value)) fieldError = "Invalid email address";
			break;
			case "message":
				if (!value.trim()) fieldError = "Message is required";
			break;
		}

		setContactErrors((prev) => {
			if (fieldError) {
				return { ...prev, [name]: fieldError };
			} else {
				const { [name]: _, ...rest } = prev;
				return rest;
			}
		});
    }

	const handleCheckboxChange = newChecked => {
		if (checkedError) {
			setCheckedError(false)
		}
		setChecked(newChecked)
	}

	const handleSubmit = async () => {
		if (!validateForm()) return
		try {
			const userData = {
				firstName,
				lastName,
				email,
				phoneNumber: number,
				storeUrl: shopName,
				designation,
			};
			const response = await fetch(
				`${backendBaseUrl}/user/create`,
				{
					method: 'POST',
					headers: {
						"Content-Type": "application/json",
					},
					body: JSON.stringify(userData),
				}
			);
			
			const data = await response.json();
			
			if (!response.ok) {
				throw new Error(data.message || "Something went wrong");
			}
			
			if (response.status === 201) {
				setFormData({
					firstName: "",
					lastName: "",
					email: "",
					number: "",
					designation: "",
				});
				setErrors({});
				setChecked(false);
				getSelectedPlan();
				setTimeout(() => {
					navigate("/pricing");
				}, 1000);
			}
		} catch (error) {
			console.error("Error creating user:", error.message);
			showToast(error.message, true);
		}
	};

	const closeContactForm = () => {
		setContactPopup(false);
		setContactFormData({
			name: "",
			email: "",
			message: ""
		});
	};	

	const handleContactForm = async () => {
		if (!validateContactForm()) return
        try {
            const response = await fetch(
                `${backendBaseUrl}/contact-us/get-query?shop=${shopName}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(contactFormData),
                }
            )
			
			const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || "Something went wrong");
            }

            if (response.status === 201) {
                setContactPopup(false)
                setContactFormData({
                    name: "",
                    email: "",
                    message: "",
                })
            }
        } catch (error) {
            console.error("Error Form submit:", error.message)
            showToast(error.message, true)
        }
    }

	return (
		<Page title="Video Vibe">
			<BlockStack gap={200}>
				<Card>
					<InlineStack align="space-between">
						<BlockStack align="space-between">
							<Text variant="headingXl" as="h2">
								Welcome to Video Vibe{" "}
							</Text>

							<div>
								<Button onClick={() => setContactPopup(true)}>Contact Us</Button>
							</div>
						</BlockStack>

						<div style={{ width: "150px" }}>
							<img
								style={{ width: "100%" }}
								src={WelcomeImage}
								alt=""
								aria-hidden="true"
							/>
						</div>
					</InlineStack>
				</Card>

				<Card padding={0}>
					<div
						style={{
							display: "flex",
							flexDirection: "column",
							rowGap: "8px",
							padding: "16px",
						}}
					>
						<Text variant="headingMd" as="h6">
							{" "}
							User Info{" "}
						</Text>
						<Grid>
							<Grid.Cell
								columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6, xl: 6 }}
							>
								<TextField
									label={
										<span>
											First Name
											<span style={{ color: "red" }}> *</span>
										</span>
									}
									value={firstName}
									autoComplete="off"
									onChange={value =>
										handleFormChange(value, "firstName")
									}
									maxLength={20}
									showCharacterCount
									error={errors.firstName}
								/>
							</Grid.Cell>
							<Grid.Cell
								columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6, xl: 6 }}
							>
								<TextField
									label={
										<span>
											Last Name
											<span style={{ color: "red" }}> *</span>
										</span>
									}
									value={lastName}
									autoComplete="off"
									onChange={value =>
										handleFormChange(value, "lastName")
									}
									maxLength={20}
									showCharacterCount
									error={errors.lastName}
								/>
							</Grid.Cell>
						</Grid>

						<Grid>
							<Grid.Cell
								columnSpan={{ xs: 6, sm: 6, md: 4, lg: 4, xl: 4 }}
							>
								<TextField
									label={
										<span>
											Email
											<span style={{ color: "red" }}> *</span>
										</span>
									}
									type="email"
									value={email}
									autoComplete="off"
									onChange={value =>
										handleFormChange(value, "email")
									}
									maxLength={50}
									showCharacterCount
									error={errors.email}
								/>
							</Grid.Cell>
							<Grid.Cell
								columnSpan={{ xs: 6, sm: 6, md: 4, lg: 4, xl: 4 }}
							>
								<div style={{ marginBottom: "4px" }}>
									<Text as="p">
										{" "}
										Mobile
										<span style={{ color: "red" }}> *</span>
									</Text>
								</div>
								<PhoneInput
									countryCodeEditable={false}
									country={"in"}
									value={number}
									onChange={value =>
										handleFormChange(value, "number")
									}
									inputStyle={{
										width: "100%",
										height: "32px",
										border: "1px solid #8A8A8A",
										borderRadius: "8px",
									}}
									inputProps={{ name: "phone", required: true }}
								/>
								<InlineError message={errors.number} />
							</Grid.Cell>
							<Grid.Cell
								columnSpan={{ xs: 6, sm: 6, md: 4, lg: 4, xl: 4 }}
							>
								<TextField
									label={
										<span>
											Designation
											<span style={{ color: "red" }}> *</span>
										</span>
									}
									value={designation}
									autoComplete="off"
									onChange={value =>
										handleFormChange(value, "designation")
									}
									maxLength={20}
									showCharacterCount
									error={errors.designation}
								/>
							</Grid.Cell>
						</Grid>
					</div>
					<Divider/>
					<div style={{ backgroundColor: "#F7F7F7"}}>
						<Box padding={400} background="bg-subdued">
							<InlineStack align="space-between">
								<BlockStack gap={200}>
									<div
										style={{
											display: "flex",
											alignItems: "center",
											cursor: "pointer",
										}}
									>
										<Checkbox
											checked={checked}
											onChange={handleCheckboxChange}
										/>
										<div
											style={{
												color: "#005BD3",
												cursor: "pointer",
												display: "flex",
												columnGap: "6px",
												alignItems: "center",
											}}
											onClick={() => setPopupOpen(true)}
										>
											<div style={{ textDecoration: "underline" }}>
												Agree to terms and conditions
											</div>
											<Icon source={ViewIcon} tone="base" />
										</div>
									</div>
									{checkedError && (
										<InlineError
											message="Please check before submission"
											fieldID="myFieldID"
										/>
									)}
								</BlockStack>
								<div>
									<Button variant="primary" onClick={handleSubmit}>Submit</Button>
								</div>
							</InlineStack>
						</Box>
					</div>

					{contactPopup && (
						<div className="modal-overlay">
							<div className="modal">
								<div className="title-bar">
									<Text variant="headingMd" as="h6">
										Contact us Form
									</Text>
									<div className="close-btn" onClick={closeContactForm}>
										<Icon source={XIcon} />
									</div>
								</div>
								<div
									className="modal-body d-flex flex-direction"
									style={{ rowGap: "16px" }}
								>
									<TextField
										label="Full Name"
										value={contactFormData.name}
										onChange={value => handleContactFormChange(value, "name")}
										autoComplete="off"
										required
										maxLength={50}
										showCharacterCount
										error={contactErrors?.name}
									/>
	
									<TextField
										label="Email Address"
										value={contactFormData.email}
										onChange={value => handleContactFormChange(value, "email")}
										autoComplete="off"
										required
										maxLength={50}
										showCharacterCount
										error={contactErrors?.email}
									/>
	
									<TextField
										label="Your Message"
										multiline={4}
										value={contactFormData.message}
										onChange={value => handleContactFormChange(value, "message")}
										autoComplete="off"
										required
										maxLength={700}
										showCharacterCount
										error={contactErrors?.message}
									/>

									<Button variant="primary" onClick={() => handleContactForm()}>
										Submit
									</Button>
								</div>
							</div>
						</div>
					)}

					{popupOpen && (
						<>
							<div className="modal-overlay">
								<div className="modal">
									<div className="title-bar">
										<Text variant="headingMd" as="h6">
											Terms and conditions
										</Text>
										<div
											className="close-btn"
											onClick={() => setPopupOpen(false)}
										>
											<Icon source={XIcon} />
										</div>
									</div>
									<div className="modal-body d-flex flex-direction">
										<p>
											Video Vibe Commerce is the best Shopify
											app development company offering
											end-to-end Shopify solutions all around
											the globe. The following privacy policy
											will provide detail information about
											collecting your data in app. By using
											our apps or you are agreeing to our
											terms and policies. By signing up for
											services you are agreeing to be bounded
											by these Privacy Policies. We reserve
											the right, at our sole discretion and
											without prior notice, and your continued
											access or use of the services signifies
											your acceptance of the updated or
											modified Privacy Policy.{" "}
										</p>
										<br />
										{/* <strong>Information the App Collects</strong>
										<br />
										<strong>1. Access Read/Write Order</strong>
										<p>
											We use to take access for script tags to manage display our
											app content in frontend of store. Basically we register our
											script tag with shopify to store so that we can perform
											events, actions as per the functionality of the apps.
										</p>
										<strong>2. Access Themes</strong>
										<p>
											We collect this information to get logo of the store for
											sending it in email.{" "}
										</p> */}
										<strong>
											How Do We Use Your Personal Information
											collected from the app?
										</strong>
										<p>
											We dont store any kind of personal
											information at our end from app. We do
											not share any kind details to any third
											party applications out side the app.{" "}
										</p>
										<strong>Contact Us</strong>
										<p>
											For more information about our privacy
											practices, if you have questions, or if
											you would like to make a complaint,
											please contact us by e-mail at
											support@videovibecommerce.com.
										</p>
										<p />
									</div>
								</div>
							</div>
						</>
					)}
				</Card>
			</BlockStack>
		</Page>
	)
}

export default Welcome
