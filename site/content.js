/*
 * Portfolio content: the single source of truth for every page.
 * Edit it in the visual editor, or by hand and then run:  node build.js
 */
const PORTFOLIO = {
  "siteUrl": "https://sbchandra20020-droid.github.io/Portfolio_V_F",
  "seo": {
    "title": "S Bhuvana Chandra · Embedded Engineer (UAV, Sensors, IoT) · Hyderabad",
    "description": "S Bhuvana Chandra is an embedded engineer at Tara UAV Drones, Hyderabad: ESP32/STM32 firmware, sensor fusion, LiDAR obstacle avoidance, 4G MAVLink telemetry and RF. Open to embedded, R&D, robotics, sensors and IoT roles.",
    "resumeDescription": "S Bhuvana Chandra: Embedded Engineer (UAV systems) in Hyderabad. UAV electronics, embedded firmware, sensor integration and long-range wireless links."
  },
  "labels": {
    "about": "About",
    "aboutNote": "Who I am",
    "experience": "Experience",
    "experienceNote": "Where I’ve worked",
    "projects": "Projects",
    "projectsNote": "{n} builds",
    "moreProjects": "More builds",
    "skills": "Skills",
    "skillsNote": "What I work with",
    "education": "Education",
    "educationNote": "Foundations",
    "contact": "Contact",
    "contactNote": "Get in touch",
    "contactHeading": "Let’s build something that flies.",
    "downloadResume": "Download resume",
    "emailMe": "Email me",
    "statusPrefix": "Open to"
  },
  "person": {
    "name": "S Bhuvana Chandra",
    "fullName": "Sangem Bhuvana Chandra",
    "initials": "SBC",
    "title": "Embedded Engineer",
    "focus": "UAV Systems",
    "tagline": "UAV electronics, embedded firmware, sensor integration and long-range wireless links.",
    "pitch": "I design, build and field-test the electronics that keep drones measurable, controllable and safe: ESP32 and STM32 firmware, sensor fusion, LiDAR obstacle avoidance and 4G MAVLink telemetry.",
    "location": "Hyderabad, Telangana, India",
    "city": "Hyderabad, IN",
    "email": "s.b.chandra2002@gmail.com",
    "photo": "assets/img/photo.jpg",
    "openTo": "Embedded, R&D, robotics, sensors & IoT roles",
    "links": {
      "linkedin": "https://www.linkedin.com/in/sangem-bhuvana-chandra-81a45125a/",
      "resumePdf": "https://drive.google.com/uc?export=download&id=1kb68oM-s3Zty13n3mU3tZHscuHpxPyqL",
      "github": "https://github.com/sbchandra20020-droid",
      "other": []
    },
    "firstName": "Bhuvana Chandra",
    "lastName": "Sangem",
    "address": {
      "locality": "Hyderabad",
      "region": "Telangana",
      "country": "IN"
    }
  },
  "glance": [
    {
      "label": "Based in",
      "value": "Hyderabad, IN"
    },
    {
      "label": "Currently",
      "value": "Tara UAV Drones"
    },
    {
      "label": "Since",
      "value": "Nov 2024"
    },
    {
      "label": "Degree",
      "value": "B.Tech ECE"
    }
  ],
  "summary": "Embedded Engineer with hands-on experience in UAV electronics, embedded firmware, sensor integration, real-time data acquisition and wireless communication systems. Experienced with ESP32, STM32, Raspberry Pi, MAVLink, LiDAR, 4G/LTE and embedded protocols including I2C, SPI, UART, CAN, SBUS and TCP/IP. Developed and integrated embedded systems for UAV telemetry, obstacle avoidance, battery monitoring, propulsion testing and long-range communication.",
  "about": [
    "I’m an embedded engineer at Tara UAV Drones in Hyderabad, where I build the electronics around the aircraft: a ground command and logging module, a propulsion thrust bench, battery-health monitoring, LiDAR obstacle avoidance and 4G telemetry.",
    "I work across the whole stack: PCB design in KiCad, firmware in C/C++ on ESP32 and STM32, Python tooling, and field testing. Before Tara UAV I was a robotics trainer at Leap Robots, teaching students on Arduino, ESP and Raspberry Pi."
  ],
  "strengths": [
    {
      "ref": "FW",
      "title": "Embedded firmware",
      "text": "C / C++ on ESP32 and STM32: real-time acquisition, on-device logging and web interfaces."
    },
    {
      "ref": "SNS",
      "title": "Sensors & integration",
      "text": "IMU fusion, LiDAR, load cells and hall sensors, integrated into working systems."
    },
    {
      "ref": "RF",
      "title": "Wireless & RF",
      "text": "MAVLink over LTE, LoRa, Wi-Fi, and SDR spectrum analysis on HackRF."
    },
    {
      "ref": "HW",
      "title": "Hardware & bring-up",
      "text": "KiCad PCB design, board bring-up and debug, and field testing."
    }
  ],
  "interests": [
    "Embedded Systems",
    "UAV Electronics",
    "Sensor Fusion",
    "Real-Time Data Acquisition",
    "IoT Firmware Development",
    "RF Communication Systems"
  ],
  "experience": [
    {
      "role": "Junior Embedded Engineer",
      "org": "Tara UAV Drones",
      "start": "Nov 2024",
      "end": "Present",
      "location": "Hyderabad",
      "points": [
        "Developed a **TenDOF Ground Command & Logging Module** for UAV telemetry, sensor fusion, Wi-Fi control and real-time data logging on ESP32.",
        "Designed a **Thrust Bench** for real-time measurement of thrust, RPM, voltage, current and temperature in propulsion testing.",
        "Developed a **multi-cell Li-Po battery health monitor** with RFID authentication and real-time data logging on ESP32.",
        "Implemented real-time **obstacle detection and avoidance** using four directional LiDAR sensors and a 360° LiDAR module.",
        "Designed an **SBUS master–slave switching module** for control transfer between primary and secondary transmitters.",
        "Built a **4G MAVLink telemetry system** using a Quectel EC200U-EU, Raspberry Pi/Luckfox, MAVProxy, Tailscale and Mission Planner.",
        "Developed an **RF monitoring system** on HackRF Pro for spectrum analysis and wireless device detection.",
        "Worked on **STM32F405 flight-controller firmware**, implementing I2C, SPI, UART/USART, SBUS and CAN communication."
      ],
      "links": [
        {
          "label": "TenDOF docs",
          "url": "https://drive.google.com/drive/folders/1Iyoxis3WLRP9PPQxul5N1OY3LekbG9YG?usp=drive_link"
        },
        {
          "label": "Thrust Bench",
          "url": "https://drive.google.com/drive/folders/1yFHRfgtUS02eqjAdW3dFcGoxfQkqWYk4?usp=drive_link"
        },
        {
          "label": "Li-Po Monitor",
          "url": "https://drive.google.com/drive/folders/1atz14M6Sl0p-Uh1Ubol7CHoduuiOkuU5?usp=drive_link"
        },
        {
          "label": "RF Monitor",
          "url": "https://drive.google.com/drive/folders/1SgPp9nEZyecl6w_XS412kKIhqG2wcCQE?usp=drive_link"
        }
      ]
    },
    {
      "role": "Robotics Trainer",
      "org": "Leap Robots LLP",
      "start": "May 2024",
      "end": "Oct 2024",
      "location": "Hyderabad",
      "points": [
        "Designed and implemented R&D solutions for robotics projects.",
        "Trained students in robotics on **Arduino, ESP and Raspberry Pi** platforms.",
        "Explored new applications of embedded systems in hands-on R&D projects."
      ],
      "links": [
        {
          "label": "Experience letter",
          "url": "https://drive.google.com/file/d/1jB0In3uHKjjAoAhx4M094f6OPYHXXzE8/view?usp=drive_link"
        }
      ]
    }
  ],
  "categories": [
    "UAV",
    "Sensors",
    "Wireless & RF",
    "IoT",
    "Robotics",
    "Hardware"
  ],
  "projects": [
    {
      "id": "mavlink-4g",
      "name": "4G MAVLink Telemetry System",
      "year": 2026,
      "featured": true,
      "cats": [
        "UAV",
        "Wireless & RF",
        "IoT"
      ],
      "summary": "Long-range UAV telemetry and control over the cellular network.",
      "metrics": [
        "0.5–1 s max latency",
        "4G LTE"
      ],
      "built": "A companion computer (Raspberry Pi / Luckfox) with a Quectel EC200U-EU LTE modem, bridged to the flight controller over MAVLink. MAVProxy routes the stream, Tailscale provides a secure private network across the cellular link, and TCP/UDP forwarding delivers telemetry to Mission Planner.",
      "result": "Long-range telemetry and control over 4G with a maximum latency of 0.5–1 s.",
      "tags": [
        "MAVLink",
        "Quectel EC200U-EU",
        "Raspberry Pi",
        "Luckfox",
        "MAVProxy",
        "Tailscale",
        "Mission Planner"
      ],
      "links": []
    },
    {
      "id": "thrust-bench",
      "name": "Thrust Bench",
      "year": 2025,
      "featured": true,
      "cats": [
        "UAV",
        "Sensors",
        "Hardware"
      ],
      "summary": "Propulsion test rig for motors and propellers.",
      "metrics": [
        "Up to 20 kg",
        "±10–30 g accuracy"
      ],
      "built": "Load-cell, hall-effect RPM and thermal sensing plus voltage and current measurement. A dual-ESP32 architecture separates acquisition from control and I/O, and a PC GUI provides live plots, logging and pass/fail envelopes.",
      "result": "Measures thrust up to 20 kg with ±10–30 g accuracy, alongside RPM, voltage, current and temperature.",
      "tags": [
        "ESP32",
        "Load cell",
        "DAQ",
        "GUI"
      ],
      "links": [
        {
          "label": "Photos / docs",
          "url": "https://drive.google.com/drive/folders/1yFHRfgtUS02eqjAdW3dFcGoxfQkqWYk4?usp=drive_link"
        }
      ]
    },
    {
      "id": "lidar-avoidance",
      "name": "LiDAR Obstacle Avoidance",
      "year": 2025,
      "featured": true,
      "cats": [
        "UAV",
        "Sensors",
        "Robotics"
      ],
      "summary": "Real-time obstacle detection and avoidance for a quadrotor.",
      "metrics": [
        "Up to 50 m range",
        "5 LiDAR sensors"
      ],
      "built": "Four directional LiDAR sensors for close-range detection plus a 360° LiDAR for full-perimeter mapping, with avoidance responses integrated into the flight stack.",
      "result": "Real-time detection and avoidance with a detection range of up to 50 m.",
      "tags": [
        "LiDAR",
        "Quadrotor",
        "Real-time control"
      ],
      "links": []
    },
    {
      "id": "lipo-monitor",
      "name": "Li-Po Battery Health Monitor",
      "year": 2026,
      "featured": true,
      "cats": [
        "UAV",
        "Sensors",
        "IoT"
      ],
      "summary": "Secure multi-cell battery monitoring with RFID authentication.",
      "metrics": [
        "3S–6S packs",
        "RFID-gated"
      ],
      "built": "An ESP32 system with RFID authentication and tamper logging. It streams per-pack voltage, current and temperature over Wi-Fi (TCP/IP), with on-board logging and web read-outs.",
      "result": "A proof of concept for secure, logged health monitoring of 3S–6S Li-Po packs.",
      "tags": [
        "ESP32",
        "RFID",
        "TCP/IP"
      ],
      "links": [
        {
          "label": "Photos / docs",
          "url": "https://drive.google.com/drive/folders/1atz14M6Sl0p-Uh1Ubol7CHoduuiOkuU5?usp=drive_link"
        }
      ]
    },
    {
      "id": "tendof",
      "name": "TenDOF Ground Command & Logging",
      "year": 2025,
      "featured": true,
      "cats": [
        "UAV",
        "Sensors",
        "IoT"
      ],
      "summary": "Sensor fusion, live telemetry and pilot commands for fixed-wing UAVs.",
      "metrics": [
        "10-DOF fusion",
        "Wi-Fi web UI"
      ],
      "built": "An ESP32 module with 10-DOF sensing (MPU-6050 IMU, magnetometer, barometer) and sensor fusion for attitude. A web interface over Wi-Fi provides live telemetry, mode switching and command input, with real-time logging on board.",
      "result": "Combined pilot aid and data logger for mission playback and tuning.",
      "tags": [
        "ESP32",
        "MPU-6050",
        "Sensor fusion",
        "HTTP / TCP"
      ],
      "links": [
        {
          "label": "Photos / docs",
          "url": "https://drive.google.com/drive/folders/1Iyoxis3WLRP9PPQxul5N1OY3LekbG9YG?usp=drive_link"
        }
      ]
    },
    {
      "id": "rf-monitor",
      "name": "RF Monitor",
      "year": 2026,
      "featured": true,
      "cats": [
        "Wireless & RF"
      ],
      "summary": "Real-time SDR dashboard for spectrum analysis and device detection.",
      "metrics": [
        "HackRF Pro",
        "Live waterfall"
      ],
      "built": "A Python SDR dashboard on HackRF Pro with a live waterfall, signal-strength analysis across the swept spectrum, and automatic detection of Wi-Fi, Bluetooth and BLE devices.",
      "result": "A real-time spectrum view with automatic wireless device detection.",
      "tags": [
        "HackRF Pro",
        "SDR",
        "Python",
        "Spectrum analysis"
      ],
      "links": [
        {
          "label": "Photos / docs",
          "url": "https://drive.google.com/drive/folders/1SgPp9nEZyecl6w_XS412kKIhqG2wcCQE?usp=drive_link"
        }
      ]
    },
    {
      "id": "sbus-switch",
      "name": "Master–Slave SBUS Switch",
      "year": 2025,
      "cats": [
        "UAV",
        "Hardware"
      ],
      "summary": "Redundant RC control between two receivers. Custom schematic and PCB with signal buffering and logic control for clean SBUS switching and fail-safe behaviour.",
      "tags": [
        "SBUS",
        "Redundancy",
        "PCB design"
      ],
      "links": []
    },
    {
      "id": "lifi-lora",
      "name": "Navigation via Li-Fi + LoRa",
      "year": 2023,
      "cats": [
        "Wireless & RF",
        "IoT"
      ],
      "summary": "Smart-navigation prototype: Li-Fi for infrastructure-to-vehicle and LoRa for vehicle-to-infrastructure communication.",
      "tags": [
        "Li-Fi",
        "LoRa",
        "IoT"
      ],
      "links": []
    },
    {
      "id": "lora-radio",
      "name": "Hand Radio using LoRa",
      "year": 2022,
      "cats": [
        "Wireless & RF"
      ],
      "summary": "One-way long-range voice/data link, extendable to two-way; RF chain built and range-tested end to end.",
      "tags": [
        "LoRa",
        "RF",
        "Prototype"
      ],
      "links": []
    },
    {
      "id": "uav-tx",
      "name": "Custom UAV Transmitter",
      "year": 2025,
      "cats": [
        "UAV",
        "Hardware"
      ],
      "summary": "ESP32-based transmitter with joystick and switch inputs, outputting SBUS and HID, on a custom PCB.",
      "tags": [
        "ESP32",
        "SBUS",
        "HID",
        "PCB"
      ],
      "links": []
    },
    {
      "id": "patch-antenna",
      "name": "Microstrip Patch Antenna",
      "year": null,
      "cats": [
        "Wireless & RF"
      ],
      "summary": "Antenna for 5G bands, designed and simulated in Ansys and optimised for gain and efficiency.",
      "tags": [
        "RF",
        "5G",
        "Ansys"
      ],
      "links": []
    },
    {
      "id": "robotic-arm",
      "name": "Hexa Robotic Arm",
      "year": 2024,
      "cats": [
        "Robotics",
        "IoT"
      ],
      "summary": "Six-DOF robotic arm with inverse-kinematics servo control and remote operation from a mobile app.",
      "tags": [
        "Robotics",
        "6-DOF",
        "IoT"
      ],
      "links": []
    }
  ],
  "skills": [
    {
      "group": "Languages",
      "ref": "LANG",
      "items": [
        "C",
        "Embedded C",
        "C++",
        "Python",
        "Java"
      ]
    },
    {
      "group": "Microcontrollers & boards",
      "ref": "MCU",
      "items": [
        "ESP32 / ESP32-S3 / ESP8266",
        "STM32",
        "Raspberry Pi",
        "Luckfox"
      ]
    },
    {
      "group": "Protocols & buses",
      "ref": "BUS",
      "items": [
        "I2C",
        "SPI",
        "UART / USART",
        "CAN",
        "SBUS",
        "MAVLink",
        "TCP/IP",
        "UDP",
        "LoRa"
      ]
    },
    {
      "group": "Sensors & RF hardware",
      "ref": "RF",
      "items": [
        "LiDAR",
        "IMU (MPU-6050)",
        "Load cells",
        "RFID",
        "Quectel EC200U-EU (LTE)",
        "HackRF Pro (SDR)"
      ]
    },
    {
      "group": "Tools",
      "ref": "SW",
      "items": [
        "KiCad",
        "Arduino IDE",
        "Mission Planner",
        "QGroundControl",
        "MAVProxy",
        "Tailscale",
        "Ubuntu / Linux"
      ]
    },
    {
      "group": "Engineering practice",
      "ref": "ENG",
      "items": [
        "Sensor fusion",
        "Real-time data acquisition",
        "PCB design & bring-up",
        "Field testing",
        "Problem solving"
      ]
    }
  ],
  "education": [
    {
      "degree": "B.Tech, Electronics & Communication Engineering",
      "school": "MLR Institute of Technology",
      "location": "Hyderabad, Telangana",
      "start": "Nov 2020",
      "end": "May 2024",
      "score": "CGPA 7.2 / 10"
    },
    {
      "degree": "Senior Secondary (XII)",
      "school": "Narayana Junior College",
      "location": "Hyderabad, Telangana",
      "start": "Aug 2018",
      "end": "May 2020",
      "score": "8.23 / 10"
    }
  ]
};

if (typeof module !== 'undefined') module.exports = PORTFOLIO;
else window.PORTFOLIO = PORTFOLIO;
