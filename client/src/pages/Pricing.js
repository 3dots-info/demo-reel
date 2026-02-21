// React Imports
import React, { useState, useEffect, useCallback } from "react"

// Shopify Imports
import {
    Grid,
    Card,
    Text,
    Icon,
    Button,
    ButtonGroup,
    TextField,
    BlockStack,
    List,
    Badge,
    InlineError,
    DatePicker,
    Popover,
    Divider,
    Banner,
    Box,
    Page,
    InlineStack,
    Spinner,
    Tooltip,
} from "@shopify/polaris"
import { CalendarIcon, StatusActiveIcon, XIcon } from "@shopify/polaris-icons"

// Custom Component
import { useToastHandler } from "../services/ApiMesaageHandling"
import { useShop } from "../services/ShopContext"

// Third Party Imports
import { useNavigate } from "react-router-dom"

const Pricing = () => {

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
    const showToast = useToastHandler()

    // State
    const [paymentOption, setPaymentOption] = useState("monthly");
    const [plans, setPlans] = useState([])
    const [selectedPlans, setSelectedPlans] = useState({})
    const [reviews, setReviews] = useState([])
    const [contactPopup, setContactPopup] = useState(false)
    const [contactFormData, setContactFormData] = useState({
        name: "",
        email: "",
        message: "",
    })
    const [errors, setErrors] = useState({
        name: "",
        email: "",
        message: "",
    });

    const [subscribeEmail, setSubscribeEmail] = useState("")
    const [planWarningPopup, setPlanWarningPopup] = useState(false)
    const [cancelPlanWarningPopup, setCancelPlanWarningPopup] = useState(false)
    const [selectPlan, setSelectPlan] = useState({
        planType: "",
        planLevel: null,
    })
    const [popoverActive, setPopoverActive] = useState(false)
    const [{ month, year }, setDate] = useState({
        month: new Date().getMonth(),
        year: new Date().getFullYear(),
    })

    const [selectedDate, setSelectedDate] = useState({
        start: new Date(),
        end: new Date(),
    })
    const [errorMessage, setErrorMessage] = useState({ email: "", date: "" })
    const [loading, setLoading] = useState("")

    const getTomorrowDate = () => {
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)

        const year = tomorrow.getFullYear()
        const month = String(tomorrow.getMonth() + 1).padStart(2, "0") // Ensure 2-digit month
        const day = String(tomorrow.getDate()).padStart(2, "0") // Ensure 2-digit day

        return `${year}-${month}-${day}` // Format: YYYY-MM-DD
    }

    const [reminderDate, setReminderDate] = useState("")

    const handleMonthChange = useCallback((month, year) => setDate({ month, year }), [])

    // const togglePopoverActive = useCallback(() => {  setErrorMessage(""); setPopoverActive(active => !active), []})
    const togglePopoverActive = () => {
        setErrorMessage("")
        setPopoverActive(active => !active)
    }

    function formatDate(date) {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, "0")
        const day = String(date.getDate()).padStart(2, "0")
        return `${year}-${month}-${day}`
    }

    const handleConfirm = () => {
        setReminderDate(formatDate(selectedDate.start))
        setPopoverActive(false)
    }

    const handleFormChange = (value, name) => {
        if (name === "name" || name === "message") {
            const alphabetRegex = /^[A-Za-z\s]*$/;
            if (!alphabetRegex.test(value)) {
                return;
            }
        }

        setContactFormData({ ...contactFormData, [name]: value });

        // Clear error on change
        setErrors({ ...errors, [name]: "" });

    };

    const validateForm = () => {
        let newErrors = {};
        let isValid = true;

        if (!contactFormData.name.trim()) {
            newErrors.name = "Full name is required";
            isValid = false;
        } else if (contactFormData.name.trim().length < 2) {
            newErrors.name = "Name must be at least 2 characters";
            isValid = false;
        }

        if (!contactFormData.email.trim()) {
            newErrors.email = "Email is required";
            isValid = false;
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactFormData.email)) {
            newErrors.email = "Enter a valid email address";
            isValid = false;
        }

        if (!contactFormData.message.trim()) {
            newErrors.message = "Message is required";
            isValid = false;
        } else if (contactFormData.message.trim().length < 10) {
            newErrors.message = "Message should be at least 10 characters long";
            isValid = false;
        }

        setErrors(newErrors);

        return isValid;
    };

    const handleContactForm = async () => {
        if (!validateForm()) return;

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
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(JSON.stringify(errorData));
            }

            const data = await response.json();
            if (response.status === 201) {
                setContactPopup(false);
                setContactFormData({
                    name: "",
                    email: "",
                    message: "",
                });
            }
        } catch (error) {
            console.error("Error Form submit:", error);
            showToast(error, true);
        }
    };

    const hideModal = () => {
        setPlanWarningPopup(false)
    }

    const getAllPlan = async () => {
        try {
            const response = await fetch(`${backendBaseUrl}/sub-scription/plan-all`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                },
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData))
            }

            const data = await response.json()
            setPlans(data.data)
        } catch (error) {
            console.error("Error fetching data:", error)
        }
    }

    const getReview = async () => {
        try {
            const response = await fetch(`${backendBaseUrl}/app-review/fetch`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                },
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData))
            }

            const data = await response.json()
            setReviews(data?.data)
        } catch (error) {
            console.error("Error fetching data:", error)
        }
    }

    const getSelectedPlan = async () => {
        if (shopName) {
            try {
                const response = await fetch(
                    `${backendBaseUrl}/sub-scription/plan-list?shop=${shopName}`,
                    {
                        method: "GET",
                        headers: {
                            "Content-Type": "application/json",
                        },
                    }
                )

                if (!response.ok) {
                    const errorData = await response.json()
                    throw new Error(JSON.stringify(errorData))
                }

                const data = await response.json()
                setSelectedPlans(data.data.plan)
            } catch (error) {
                console.error("Error fetching data:", error)
            }
        }
    }

    useEffect(() => {
        getAllPlan()
        // getReview()
    }, [shopName])

    useEffect(() => {
        getAllPlan()
        getSelectedPlan()
    }, [shopName])

    const handleSelectPlan = (plan, level) => {
        setPlanWarningPopup(true)
        setSelectPlan({
            planType: plan,
            planLevel: level,
        })
    }

    const confirmSelectPlan = async () => {
        const requestData = { shop: shopName, planType: selectPlan.planType, interval: paymentOption === "monthly" ? "EVERY_30_DAYS" : "ANNUAL" }
        setLoading("submit")
        try {
            const response = await fetch(`${backendBaseUrl}/sub-scription/choose-plan`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestData),
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData))
            }

            const data = await response.json()
            if (data?.data) {
                window.open(data.data, "_top")
            } else {
                navigate("/dashboard")
            }
        } catch (error) {
            console.error("Error selecting plan:", error)
            showToast(error, true)
        } finally {
            setLoading("")
        }
    }

    const handleCancelPlan = async () => {
        try {
            const response = await fetch(
                `${backendBaseUrl}/sub-scription/plan-cancel?shop=${shopName}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData))
            }

            // showToast(response.data?.message);
            getSelectedPlan()
            setCancelPlanWarningPopup(false)
        } catch (error) {
            console.error("Error cancel plan:", error)
            showToast(error, true)
            setCancelPlanWarningPopup(false)
        }
    }

    const handleSubscribe = async () => {
        let errors = {}
        // Validate Email
        if (!subscribeEmail) {
            errors.email = "Email is required."
        } else if (!/^\S+@\S+\.\S+$/.test(subscribeEmail)) {
            errors.email = "Enter a valid email address."
        }

        // Validate Reminder Date
        if (!reminderDate) {
            errors.date = "Reminder date is required."
        }
        // If errors exist, set the error messages and return
        if (Object.keys(errors).length > 0) {
            setErrorMessage(errors)
            return
        }
        try {
            const response = await fetch(
                `${backendBaseUrl}/reminder-subscription/set/${shopName}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: subscribeEmail,
                        reminderDate: reminderDate,
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw error
            }

            if (response.status === 201) {
                const data = await response.json()
                showToast(data.message)
                setSubscribeEmail("")
                setErrorMessage({ email: "", date: "" }) // Clear errors on success
            }
        } catch (error) {
            console.log(error.message);
            showToast(error.message, true)
            setSubscribeEmail("")
        }
    }

    // const ChackPlanStatus = (plan, selectedPlans) => {
    //     if (plan === selectedPlans.planType) {
    //         if (selectedPlans.status === "active") {
    //             if (selectedPlans.interval === "ANNUAL" && paymentOption === "yearly") {
    //                 return "Cancel Plan"
    //             } else {
    //                 return "Switch to yearly"
    //             }
    //         } else {
    //             return `Select ${(plan).replace("Plan", "")}`
    //         }
    //     } else {
    //         return `Select ${(plan).replace("Plan", "")}`
    //     }
    // }

    const ChackPlanStatus = (plan, selectedPlans) => {
        const isSelected = plan === selectedPlans.planType;
        const isActive = selectedPlans.status === "active";
        const isAnnual = selectedPlans.interval === "ANNUAL";
        const isMonthly = selectedPlans.interval === "EVERY_30_DAYS";

        if (isSelected) {
            if (isActive) {
                if ((paymentOption === "yearly" && isAnnual) || (paymentOption === "monthly" && isMonthly)) {
                    return "Cancel Plan";
                } else if (paymentOption === "yearly" && isMonthly) {
                    return "Switch to yearly";
                } else if (paymentOption === "monthly" && isAnnual) {
                    return "Switch to monthly";
                }
            } else {
                return `Select ${(plan).replace("Plan", "")}`;
            }
        } else {
            return `Select ${(plan).replace("Plan", "")}`;
        }
    };

    const isPlanSelected = Object.keys(selectedPlans).length > 0

    return (
        <Page title="Pricing">
            <BlockStack gap={400}>
                {(selectedPlans.reminderViews || selectedPlans.limitReached) && (
                    <>
                        {selectedPlans.planType === "Free Plan" && (
                            <Banner title="Limit Reached" tone="warning">
                                {selectedPlans.limitReached ? (
                                    <>
                                        <Text variant="headingSm" as="h6">
                                            Looks like you’ve reached your monthly view limit, so
                                            your widgets are temporarily paused. Don’t worry — you
                                            can easily:
                                        </Text>
                                        <p>
                                            • Upgrade your plan to get more monthly views, or
                                            <br />• Wait until next month when your limit resets
                                            automatically.
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <Text variant="headingSm" as="h6">
                                            Your videos are driving amazing engagement!
                                        </Text>
                                        <p>
                                            You're almost at your {selectedPlans.viewLimit} monthly
                                            views!
                                        </p>
                                        <p>
                                            Upgrade to Basic Plan and enjoy more views, dedicated
                                            support.
                                        </p>
                                    </>
                                )}
                            </Banner>
                        )}

                        {selectedPlans.planType === "Basic Plan" && (
                            <Banner title="Limit Reached" tone="warning">
                                {selectedPlans.limitReached ? (
                                    <>
                                        <Text variant="headingSm" as="h6">
                                            Looks like you’ve reached your monthly view limit, so
                                            your widgets are temporarily paused. Don’t worry — you
                                            can easily:
                                        </Text>
                                        <p>
                                            • Upgrade your plan to get more monthly views, or
                                            <br />• Wait until next month when your limit resets
                                            automatically.
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <Text variant="headingSm" as="h6">
                                            Your videos are driving amazing engagement!
                                        </Text>
                                        <p>
                                            You're almost at your {selectedPlans.viewLimit} monthly
                                            views!
                                        </p>
                                        <p>
                                            Upgrade to Growth Plan and enjoy more views, dedicated
                                            support, and VIP growth features.
                                        </p>
                                    </>
                                )}
                            </Banner>
                        )}

                        {selectedPlans.planType === "Growth Plan" && (
                            <Banner title="Limit Reached" tone="warning">
                                {selectedPlans.limitReached ? (
                                    <>
                                        <Text variant="headingSm" as="h6">
                                            Looks like you’ve reached your monthly view limit, so
                                            your widgets are temporarily paused. Don’t worry — you
                                            can easily:
                                        </Text>
                                        <p>
                                            • Upgrade your plan to get more monthly views, or
                                            <br />• Wait until next month when your limit resets
                                            automatically.
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <Text variant="headingSm" as="h6">
                                            Your videos are driving amazing engagement!
                                        </Text>
                                        <p>
                                            You're almost at your {selectedPlans.viewLimit} monthly
                                            views!
                                        </p>
                                        <p>
                                            Upgrade to Advance Plan and enjoy more views, dedicated
                                            support, and VIP growth features.
                                        </p>
                                    </>
                                )}
                            </Banner>
                        )}
                    </>
                )}

                <div className="plan_box_main" style={{ marginBottom: "12px" }}>
                    <BlockStack gap={400}>
                        <Grid>
                            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 3, xl: 3 }}>
                                <div style={{ height: "100%" }}>
                                    <Card padding={0}>
                                        {selectedPlans.planType !== undefined ? (
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    background: `${selectedPlans.status === "active"
                                                            ? "#29845A"
                                                            : selectedPlans.status === "pending"
                                                                ? "rgba(255, 184, 0, 1)"
                                                                : "#E51C00"
                                                        }`,
                                                    padding: "12px",
                                                }}
                                            >
                                                <div style={{ color: "#fff" }}>
                                                    <Text variant="headingSm" as="h6">
                                                        {selectedPlans.planType}
                                                    </Text>
                                                </div>
                                                <div style={{ color: "#fff" }}>
                                                    <Badge
                                                        tone={
                                                            selectedPlans.status === "active"
                                                                ? "success"
                                                                : selectedPlans.status === "pending"
                                                                    ? "warning"
                                                                    : "critical"
                                                        }
                                                    >
                                                        {selectedPlans.status}
                                                    </Badge>
                                                </div>
                                            </div>
                                        ) : null}

                                        <div className="padding-16">
                                            {selectedPlans.planType !== undefined ? (
                                                <BlockStack gap="200">
                                                    <List>
                                                        {selectedPlans.planType === "Free Plan" ? (
                                                            <>
                                                                <List.Item>
                                                                    {selectedPlans.totalReel}/
                                                                    {selectedPlans.videoLimit} Reels
                                                                </List.Item>
                                                                <List.Item>
                                                                    {selectedPlans.totalViews}/
                                                                    {selectedPlans.viewLimit} View
                                                                </List.Item>
                                                            </>
                                                        ) : selectedPlans.planType === "Basic Plan" ? (
                                                            <>
                                                                <List.Item>
                                                                    {selectedPlans.totalReel}/
                                                                    {selectedPlans.videoLimit} Reels
                                                                </List.Item>
                                                                <List.Item>
                                                                    {selectedPlans.totalViews}/
                                                                    {selectedPlans.viewLimit} View
                                                                </List.Item>
                                                            </>
                                                        ) : selectedPlans.planType === "Growth Plan" ? (
                                                            <>
                                                                <List.Item>
                                                                    {selectedPlans.totalReel}/
                                                                    {selectedPlans.videoLimit} Reels
                                                                </List.Item>
                                                                <List.Item>
                                                                    {selectedPlans.totalViews}/
                                                                    {selectedPlans.viewLimit} View
                                                                </List.Item>
                                                            </>
                                                        ) : selectedPlans.planType === "Advance Plan" ? (
                                                            <>
                                                                <List.Item>
                                                                    {selectedPlans.totalReel}/
                                                                    {selectedPlans.videoLimit} Reels
                                                                </List.Item>
                                                                <List.Item>
                                                                    {selectedPlans.totalViews}/
                                                                    {selectedPlans.viewLimit} View
                                                                </List.Item>
                                                            </>
                                                        ) : null}
                                                    </List>
                                                </BlockStack>
                                            ) : (
                                                <Text variant="headingMd" as="h2">
                                                    Choose the perfect plan to get started!
                                                </Text>
                                            )}
                                        </div>
                                    </Card>
                                </div>
                            </Grid.Cell>
                            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 9, xl: 9 }}>
                                <div style={{ width: "100%" }}>
                                    <Card padding={0}>
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                padding: "14px",
                                                width: "100%",
                                            }}
                                        >
                                            {/* Left Column */}
                                            <div
                                                style={{
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    justifyContent: "space-between",
                                                    width: "100%",
                                                }}
                                            >
                                                <div>
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            flexDirection: "column",
                                                            gap: "6px",
                                                        }}
                                                    >
                                                        <p
                                                            style={{
                                                                fontWeight: "500",
                                                                fontSize: "16px",
                                                            }}
                                                        >
                                                            Reminder to cancel your subscription
                                                        </p>
                                                        <p
                                                            style={{
                                                                fontWeight: "400",
                                                                fontSize: "13px",
                                                            }}
                                                        >
                                                            We value your decision to cancel. Please log in
                                                            to your subscription and <br /> manually cancel
                                                            it.
                                                        </p>
                                                    </div>
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            gap: "0.5rem",
                                                            marginTop: "10px",
                                                        }}
                                                    >
                                                        <div>
                                                            <TextField
                                                                label="Email"
                                                                type="email"
                                                                placeholder="Enter Email"
                                                                value={subscribeEmail}
                                                                onChange={value => {
                                                                    setErrorMessage("")
                                                                    setSubscribeEmail(value)
                                                                }}
                                                                autoComplete="off"
                                                                required
                                                            // error={errorMessage.email ? "Email is required." : null}
                                                            />
                                                            {errorMessage.email && (
                                                                <p
                                                                    style={{
                                                                        color: "red",
                                                                        fontSize: "12px",
                                                                    }}
                                                                >
                                                                    {errorMessage.email}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <Popover
                                                            active={popoverActive}
                                                            activator={
                                                                <div
                                                                    style={{
                                                                        marginTop: "4px",
                                                                    }}
                                                                >
                                                                    <Text>Reminder Date</Text>
                                                                    <Button onClick={togglePopoverActive}>
                                                                        <div
                                                                            style={{
                                                                                display: "flex",
                                                                                alignItems: "center",
                                                                                columnGap: "4px",
                                                                            }}
                                                                        >
                                                                            <Icon
                                                                                source={CalendarIcon}
                                                                                tone="base"
                                                                            />
                                                                            {formatDate(selectedDate.start)}
                                                                        </div>
                                                                    </Button>
                                                                    {errorMessage.date && (
                                                                        <p
                                                                            style={{
                                                                                color: "red",
                                                                                fontSize: "12px",
                                                                            }}
                                                                        >
                                                                            {errorMessage.date}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            }
                                                            onClose={togglePopoverActive}
                                                            preventCloseOnChildInteraction
                                                        >
                                                            <div
                                                                style={{
                                                                    padding: "16px",
                                                                }}
                                                            >
                                                                <DatePicker
                                                                    month={month}
                                                                    year={year}
                                                                    onChange={setSelectedDate}
                                                                    onMonthChange={handleMonthChange}
                                                                    selected={selectedDate}
                                                                    disableDatesBefore={new Date()}
                                                                />
                                                                {/* {errorMessage.date && <p style={{ color: "red", fontSize: "12px" }}>{errorMessage.date}</p>} */}
                                                                <div
                                                                    style={{
                                                                        marginTop: "16px",
                                                                        display: "flex",
                                                                        justifyContent: "flex-end",
                                                                    }}
                                                                >
                                                                    <Button onClick={handleConfirm}>
                                                                        Confirm
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        </Popover>
                                                    </div>
                                                </div>
                                                <div style={{ marginTop: "10px" }}>
                                                    <div style={{ marginLeft: "-8px" }}>
                                                        <Divider borderWidth="050" />
                                                    </div>
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            justifyContent: "space-between",
                                                            alignItems: "center",
                                                            marginTop: "10px",
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                display: "flex",
                                                                flexDirection: "column",
                                                            }}
                                                        >
                                                            <p
                                                                style={{
                                                                    fontWeight: "600",
                                                                    fontSize: "12px",
                                                                }}
                                                            >
                                                                {selectedPlans.trial_days} day free trial
                                                            </p>
                                                            <span
                                                                style={{
                                                                    fontWeight: "400",
                                                                    fontSize: "11px",
                                                                }}
                                                            >
                                                                <span
                                                                    style={{
                                                                        fontSize: "12px",
                                                                        fontWeight: "600",
                                                                        color: "black",
                                                                    }}
                                                                >
                                                                    ${selectedPlans.price}
                                                                    /mo
                                                                </span>{" "}
                                                                from {selectedPlans.createdAt}
                                                            </span>
                                                        </div>
                                                        {selectedPlans.planType === "Free Plan" ?
                                                            <Tooltip content="Upgrade plan to use this feature">
                                                                <Button
                                                                    variant="primary"
                                                                    disabled={selectedPlans.planType === "Free Plan"}
                                                                >
                                                                    Confirm and subscribe
                                                                </Button>
                                                            </Tooltip> :
                                                            <Button
                                                                variant="primary"
                                                                onClick={handleSubscribe}
                                                            >
                                                                Confirm and subscribe
                                                            </Button>
                                                        }
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Right Column */}
                                            {/* <div
                                                style={{
                                                    width: "30%",
                                                    height: "190px",
                                                }}
                                            >
                                                <Card padding={0}>
                                                    <Swiper
                                                        modules={[Autoplay]}
                                                        loop={true}
                                                        slidesPerView="auto"
                                                        autoplay={{
                                                            delay: 3000,
                                                            disableOnInteraction: true,
                                                        }}
                                                        style={{ height: "100%" }}
                                                    >
                                                        {reviews.map((review, index) => (
                                                            <SwiperSlide
                                                                key={index}
                                                                style={{
                                                                    background: "#EEEEEE",
                                                                    padding: "12px",
                                                                    height: "100%",
                                                                    position: "relative",
                                                                }}
                                                            >
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        marginBottom: "5px",
                                                                    }}
                                                                >
                                                                    {[...Array(review.rating)].map(
                                                                        (_, i) => (
                                                                            <Icon
                                                                                key={i}
                                                                                source={StarFilledIcon}
                                                                            />
                                                                        )
                                                                    )}
                                                                </div>

                                                                
                                                                <p
                                                                    style={{
                                                                        fontWeight: "600",
                                                                        fontSize: "12px",
                                                                        marginTop: "2px",
                                                                    }}
                                                                >
                                                                    {review.name}
                                                                </p>

                                                            
                                                                <div
                                                                    style={{
                                                                        position: "absolute",
                                                                        bottom: "10px",
                                                                        left: "12px",
                                                                        right: "12px",
                                                                    }}
                                                                >
                                                                    <p
                                                                        style={{
                                                                            fontSize: "12px",
                                                                            lineHeight: "15px",
                                                                        }}
                                                                    >
                                                                        {review.review}
                                                                    </p>
                                                                    <p
                                                                        style={{
                                                                            fontWeight: "600",
                                                                            marginTop: "10px",
                                                                        }}
                                                                    >
                                                                        Thanks
                                                                    </p>
                                                                </div>
                                                            </SwiperSlide>
                                                        ))}
                                                    </Swiper>
                                                </Card>
                                            </div> */}
                                        </div>
                                    </Card>
                                </div>
                            </Grid.Cell>
                        </Grid>

                        <div className="payment-toggle-container">
                            <div className="toggle-switch">
                                <button
                                    className={`toggle-button ${paymentOption === 'monthly' ? 'active' : ''}`}
                                    onClick={() => setPaymentOption('monthly')}
                                >
                                    Pay Monthly
                                </button>
                                <button
                                    className={`toggle-button ${paymentOption === 'yearly' ? 'active' : ''}`}
                                    onClick={() => setPaymentOption('yearly')}
                                >
                                    <InlineStack gap={200}>Pay Yearly<Badge tone="info">Save 25%</Badge></InlineStack>
                                </button>
                            </div>
                        </div>

                        <div>
                            <Grid>
                                {plans.map((plan, index) => (
                                    <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 3, lg: 3, xl: 3 }}>
                                        <Card padding={0} key={plan._id}>
                                            <div className="plan_box_inner">
                                                <div className="plan_box_inner_head">
                                                    <BlockStack gap={500}>
                                                        <Text variant="headingLg" fontWeight="semibold" as="h6">
                                                            {(plan.planType).replace("Plan", "")}
                                                        </Text>
                                                        <Text variant="heading2xl" fontWeight="semibold" as="h6">
                                                            {paymentOption === "monthly" ? `$${plan.price}` : `$${plan.annualPrice}`}
                                                            <span className="plans-price-month">/month</span>
                                                        </Text>
                                                    </BlockStack>
                                                    {index !== 0 ? (
                                                        <Box paddingBlockStart={300}>
                                                            <Button
                                                                variant={plan.level === selectedPlans.level ? "secondary" : "primary"}
                                                                fullWidth
                                                                onClick={() => {
                                                                    if (plan.planType === selectedPlans.planType) {
                                                                        if (selectedPlans.status === "active") {
                                                                            if (
                                                                                (selectedPlans.interval === "ANNUAL" && paymentOption === "yearly") ||
                                                                                (selectedPlans.interval === "EVERY_30_DAYS" && paymentOption === "monthly")
                                                                            ) {
                                                                                setCancelPlanWarningPopup(true);
                                                                            } else {
                                                                                handleSelectPlan(plan.planType, plan.level);
                                                                            }
                                                                        } else {
                                                                            handleSelectPlan(plan.planType, plan.level);
                                                                        }
                                                                    } else {
                                                                        handleSelectPlan(plan.planType, plan.level);
                                                                    }
                                                                }}
                                                            >
                                                                {ChackPlanStatus(plan.planType, selectedPlans)}
                                                            </Button>
                                                        </Box>
                                                    ) : (
                                                        selectedPlans.planType === "Free Plan" ? (
                                                            <Box paddingBlockStart={300}>
                                                                <Button fullWidth disabled>
                                                                    Current Plan
                                                                </Button>
                                                            </Box>
                                                        ) : (
                                                            <Box paddingBlockStart={300}>
                                                                <Button variant="primary" fullWidth onClick={() => handleSelectPlan(plan.planType, plan.level)}>
                                                                    Select Free
                                                                </Button>
                                                            </Box>
                                                        )
                                                    )
                                                    }
                                                </div>
                                                <Box padding={300}>
                                                    <BlockStack gap={200}>
                                                        <div className="price-feature-text">
                                                            {index === 0 ? (<Text as="p">Life Time Free</Text>) : (<Text as="p">Start Your {plan.trial_days}-Day Free Trial Today</Text>)}
                                                        </div>
                                                        <BlockStack gap={200}>
                                                            {plan.text.map((feature, idx) => (
                                                                <InlineStack
                                                                    key={idx}
                                                                    gap={200}
                                                                    wrap={false}
                                                                >
                                                                    <div>
                                                                        <Icon
                                                                            source={StatusActiveIcon}
                                                                            tone="base"
                                                                        />
                                                                    </div>
                                                                    <Text as="p">{feature}</Text>
                                                                </InlineStack>
                                                            ))}
                                                        </BlockStack>
                                                    </BlockStack>
                                                </Box>
                                            </div>
                                        </Card>
                                    </Grid.Cell>
                                ))}
                            </Grid>
                        </div>

                        <Grid>
                            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6, xl: 6 }}>
                                <div className="plan_footer">
                                    <Card>
                                        <BlockStack gap={400}>
                                            <div>
                                                <Text variant="headingMd" as="h6">
                                                    You want to customize pricing plan?
                                                </Text>
                                                <div style={{ marginTop: "4px" }}>
                                                    <Text as="p">
                                                        Let’s create a pricing plan as unique as your brand.
                                                        Contact us today for a custom quote and see how we
                                                        can adapt to support your growth.
                                                    </Text>
                                                </div>
                                            </div>
                                            <div>
                                                <Button onClick={() => setContactPopup(true)}>
                                                    Contact Us
                                                </Button>
                                            </div>
                                        </BlockStack>
                                    </Card>
                                </div>
                            </Grid.Cell>
                            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6, xl: 6 }}>
                                <div className="plan_footer">
                                    <Card>
                                        <BlockStack gap={400}>
                                            <div>
                                                <Text variant="headingMd" as="h6">
                                                    Need assistance? We’re Here to Help!
                                                </Text>
                                                <div style={{ marginTop: "4px" }}>
                                                    <Text as="p">
                                                        For any questions, troubleshooting, or guidance, our
                                                        support team is just an email away. Reach out us,
                                                        we’ll get back to you as soon as possible.
                                                    </Text>
                                                </div>
                                            </div>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    columnGap: "16px",
                                                    alignItems: "center",
                                                    height: "28px",
                                                }}
                                            >
                                                {/* <Button>Chat with Us</Button> */}
                                                <button
                                                    onClick={() => {
                                                        window.open(
                                                            "mailto:support@videovibecommerce.com",
                                                            "_blank"
                                                        )
                                                    }}
                                                    style={{
                                                        color: "#005BD3",
                                                        textDecoration: "none",
                                                        background: "none",
                                                        border: "none",
                                                        padding: 0,
                                                        cursor: "pointer",
                                                        fontSize: "inherit",
                                                        fontFamily: "inherit",
                                                    }}
                                                >
                                                    support@videovibecommerce.com
                                                </button>
                                            </div>
                                        </BlockStack>
                                    </Card>
                                </div>
                            </Grid.Cell>
                        </Grid>
                    </BlockStack>
                </div>

                {contactPopup && (
                    <div className="modal-overlay">
                        <div className="modal">
                            <div className="title-bar">
                                <Text variant="headingMd" as="h6">
                                    Contact us Form
                                </Text>
                                <div className="close-btn" onClick={() => setContactPopup(false)}>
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
                                    onChange={value => handleFormChange(value, "name")}
                                    autoComplete="off"
                                    required
                                    maxLength={50}
                                    showCharacterCount
                                    error={errors.name}
                                />

                                <TextField
                                    label="Email Address"
                                    value={contactFormData.email}
                                    onChange={value => handleFormChange(value, "email")}
                                    autoComplete="off"
                                    required
                                    maxLength={50}
                                    showCharacterCount
                                    error={errors.email}
                                />

                                <TextField
                                    label="Your Message"
                                    multiline={4}
                                    value={contactFormData.message}
                                    onChange={value => handleFormChange(value, "message")}
                                    autoComplete="off"
                                    required
                                    maxLength={700}
                                    showCharacterCount
                                    error={errors.message}
                                />

                                <ButtonGroup>
                                    <Button variant="primary" onClick={() => handleContactForm()}>
                                        Submit
                                    </Button>
                                </ButtonGroup>
                            </div>
                        </div>
                    </div>
                )}

                {planWarningPopup && (
                    <div className="modal-overlay">
                        <div className="modal">
                            <div className="title-bar" style={{}}>
                                <Text variant="headingMd" as="h6">
                                    Are you sure you want to go ahead with this plan?
                                </Text>
                                <div className="close-btn" onClick={hideModal} style={{pointerEvents: loading === "submit" ? "none" : "auto"}}>
                                    <Icon source={XIcon} />
                                </div>
                            </div>
                            <div
                                className="modal-body d-flex flex-direction"
                                style={{ rowGap: "16px" }}
                            >
                                {!isPlanSelected || selectPlan.planLevel >= selectedPlans.level ? (
                                    <>
                                        <p>
                                            🎉 <strong>Great choice!</strong> You’re upgrading your
                                            subscription. This will increase your upload limit and
                                            unlock more features.
                                            <strong>No reels will be deleted</strong>, and you can
                                            continue uploading more content.
                                        </p>
                                        <p>
                                            Enjoy your new plan and make the most of your upgraded
                                            features!
                                        </p>
                                        <p>
                                            <strong>Would you like to proceed with the upgrade?</strong>
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <p>
                                            <span
                                                style={{ color: "rgb(229, 28, 0)", fontWeight: "bold" }}
                                            >
                                                ⚠️ Warning:{" "}
                                            </span>
                                            You’re about to <strong>downgrade your subscription</strong>
                                            . This will lower your upload limit, and any reels that
                                            exceed the new limit{" "}
                                            <strong style={{ color: "red" }}>
                                                will be permanently deleted
                                            </strong>
                                            . Unfortunately, once deleted, they{" "}
                                            <strong>cannot be recovered</strong>.
                                        </p>
                                        <p>
                                            We want to make sure you’re aware before proceeding. If
                                            you’d like to keep all your reels, consider staying on your
                                            current plan or upgrading later.
                                        </p>
                                        <p>
                                            <strong>
                                                Are you sure you want to continue with the downgrade?
                                            </strong>
                                        </p>
                                    </>
                                )}

                                <ButtonGroup>
                                    <Button 
                                        variant="primary" 
                                        onClick={confirmSelectPlan} 
                                        disabled={loading === "submit"}
                                    >
                                        {loading === "submit" ? <Spinner size="small" /> : "Yes"}
                                    </Button>
                                    <Button onClick={hideModal} disabled={loading === "submit"}>No</Button>
                                </ButtonGroup>
                            </div>
                        </div>
                    </div>
                )}

                {cancelPlanWarningPopup && (
                    <div className="modal-overlay">
                        <div className="modal">
                            <div className="title-bar">
                                <Text variant="headingMd" as="h6">
                                    Are you sure you want Cancel the plan?
                                </Text>
                                <div
                                    className="close-btn"
                                    onClick={() => setCancelPlanWarningPopup(false)}
                                >
                                    <Icon source={XIcon} />
                                </div>
                            </div>
                            <div
                                className="modal-body d-flex flex-direction"
                                style={{ rowGap: "16px" }}
                            >
                                <ButtonGroup>
                                    <Button variant="primary" onClick={handleCancelPlan}>
                                        Yes
                                    </Button>
                                    <Button onClick={() => setCancelPlanWarningPopup(false)}>No</Button>
                                </ButtonGroup>
                            </div>
                        </div>
                    </div>
                )}
            </BlockStack>
        </Page>
    )
}

export default Pricing
