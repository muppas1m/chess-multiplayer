import { Button, Modal } from "react-bootstrap";


const StatusModal = (props) => {
    const { title, closeText, onHide, message } = props;
    return ( <Modal
        {...props}
        aria-labelledby="contained-modal-title-vcenter"
        keyboard={false}
        centered
    >
        <Modal.Header closeButton>
            <Modal.Title id="contained-modal-title-vcenter">
            {title}
            </Modal.Title>
        </Modal.Header>
        <Modal.Body>
            {message}
        </Modal.Body>
        <Modal.Footer>
            <Button className="btn btn-sm btn-secondary" onClick={onHide}>{closeText}</Button>
        </Modal.Footer>
    </Modal> );
}
 
export default StatusModal;